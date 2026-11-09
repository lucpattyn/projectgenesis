import {Worker} from 'node:worker_threads';
import {availableParallelism,hostname} from 'node:os';
import {readFile,writeFile,mkdir,open,rename,unlink,readdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {checkpointFingerprint} from '../checkpoints.js';
import {validateManifest,jobsFor,digest} from './batch-manifest.mjs';
import {summarize} from './batch-summary.mjs';

export async function batchIdentity() {
  const hash=createHash('sha256').update(await checkpointFingerprint());
  const names=(await readdir(new URL('./',import.meta.url))).filter(name=>name.startsWith('batch-')&&name.endsWith('.mjs')).sort();
  for(const name of names){hash.update(name);hash.update((await readFile(new URL(name,import.meta.url),'utf8')).replaceAll('\r\n','\n'));}
  hash.update((await readFile(new URL('../../scripts/run-batch.mjs',import.meta.url),'utf8')).replaceAll('\r\n','\n'));
  const git=args=>{try{return execFileSync('git',args,{encoding:'utf8',windowsHide:true,
    cwd:fileURLToPath(new URL('../../',import.meta.url))}).trim();}catch{return null;}};
  return {sourceHash:hash.digest('hex'),nodeVersion:process.version,gitCommit:git(['rev-parse','HEAD']),
    branch:git(['branch','--show-current']),dirtyStatus:git(['status','--porcelain'])};
}
async function atomicJson(path,value) {
  const temporary=`${path}.next-${randomUUID()}`;
  try {
    const handle=await open(temporary,'wx');
    try{await handle.writeFile(JSON.stringify(value,null,2));await handle.sync();}finally{await handle.close();}
    await rename(temporary,path);
  } finally {await unlink(temporary).catch(e=>{if(e.code!=='ENOENT')throw e;});}
}
async function maybeJson(path) {try{return JSON.parse(await readFile(path,'utf8'));}catch(e){if(e.code==='ENOENT')return null;throw e;}}
async function lock(directory,recover) {
  const path=join(directory,'.batch-lock.json'),token=randomUUID();
  async function acquire(){const handle=await open(path,'wx');try{await handle.writeFile(JSON.stringify({kind:'genesis-batch-lock',host:hostname(),pid:process.pid,token}));await handle.sync();}finally{await handle.close();}}
  try{await acquire();}catch(error) {
    if(error.code!=='EEXIST'||!recover)throw new Error(`Batch directory locked; only one runner is allowed. Use --recover-lock only after a crashed local runner: ${error.message}`);
    const owner=await maybeJson(path);
    if(owner?.kind!=='genesis-batch-lock'||owner.host!==hostname()||!Number.isSafeInteger(owner.pid)||owner.pid<1)throw new Error('Cannot safely recover an unknown/remote lock');
    let alive=true;try{process.kill(owner.pid,0);}catch(e){if(e.code==='ESRCH')alive=false;else throw e;}
    if(alive)throw new Error('Cannot recover a live runner lock');
    // Explicit operator recovery only. Do not run concurrent recovery attempts.
    await unlink(path);await acquire();
  }
  return async()=>{const owner=await maybeJson(path);if(owner?.token!==token)throw new Error('Batch lock ownership changed');await unlink(path);};
}

export async function runBatch(input,{outDir,blocks=['screening'],workers=1,retryFailed=false,recoverLock=false,
  maxJobs=Infinity,onEvent=()=>{},signal}={}) {
  const manifest=validateManifest(input);
  if(!Number.isSafeInteger(workers)||workers<1||workers>Math.min(manifest.resources.maxWorkers,availableParallelism()))throw new Error('Worker count exceeds manifest/host bound');
  if(!outDir)throw new Error('An explicit output directory is required');
  if(new Set(blocks).size!==blocks.length)throw new Error('Duplicate requested block');
  if(maxJobs!==Infinity&&(!Number.isSafeInteger(maxJobs)||maxJobs<0))throw new Error('Invalid maxJobs');
  const requested=jobsFor(manifest,blocks),identity=await batchIdentity(),manifestHash=digest(manifest);
  const directory=resolve(outDir);await mkdir(directory,{recursive:true});
  const release=await lock(directory,recoverLock);
  try {
    const metadataPath=join(directory,'batch.json');let metadata=await maybeJson(metadataPath);
    if(metadata) {
      if(metadata.manifestHash!==manifestHash||metadata.sourceHash!==identity.sourceHash||metadata.nodeVersion!==identity.nodeVersion)
        throw new Error('Resume manifest/source/Node identity mismatch; use a new output directory');
    } else metadata={schemaVersion:1,manifestHash,sourceHash:identity.sourceHash,nodeVersion:identity.nodeVersion,
      manifest,requestedBlocks:[],invocations:[]};
    metadata.requestedBlocks=[...new Set([...metadata.requestedBlocks,...blocks])];
    const jobs=jobsFor(manifest,metadata.requestedBlocks),records=new Map();
    await mkdir(join(directory,'runs'),{recursive:true});
    for(const job of jobs) {
      const record=await maybeJson(join(directory,'runs',`${job.id}.json`));if(!record)continue;
      const {recordDigest,...body}=record;
      if(recordDigest!==digest(body)||record.manifestHash!==manifestHash||record.sourceHash!==identity.sourceHash
        ||digest(record.job)!==digest(job)||!['completed','failed'].includes(record.status)
        ||(record.status==='completed'&&record.outcomeDigest!==digest(record.outcome)))throw new Error(`Invalid saved result: ${job.id}`);
      records.set(job.id,record);
    }
    const candidates=requested.filter(job=>!records.has(job.id)||(retryFailed&&records.get(job.id).status==='failed'));
    const queue=candidates.slice(0,maxJobs);
    metadata.invocations.push({startedAt:new Date().toISOString(),workers,blocks,retryFailed,plannedNow:queue.length,identity});
    await atomicJson(metadataPath,metadata);
    let completed=0,failed=0,position=0,cancelled=false,storageError=null;
    const abort=()=>{cancelled=true;};signal?.addEventListener('abort',abort,{once:true});
    if(signal?.aborted)cancelled=true;
    async function save(result,job) {
      const previous=records.get(job.id);
      const record={schemaVersion:1,manifestHash,sourceHash:identity.sourceHash,job,...result,
        finishedAt:new Date().toISOString(),attempts:[...(previous?.attempts??[]),
          {status:result.status,at:new Date().toISOString(),error:result.error??null}]};
      record.recordDigest=digest(record);
      await atomicJson(join(directory,'runs',`${job.id}.json`),record);records.set(job.id,record);
      result.status==='completed'?completed++:failed++;
      onEvent({type:result.status,job:job.id,seed:job.seed,treatment:job.treatment,ticks:job.ticks,completed,failed});
    }
    async function lane() {
      let worker=null;
      try {
        while(!cancelled&&!storageError&&position<queue.length) {
          const job=queue[position++];
          try {
            worker??=new Worker(new URL('./batch-worker.mjs',import.meta.url),{
              execArgv:[],resourceLimits:{maxOldGenerationSizeMb:manifest.resources.workerHeapMb}});
          } catch(error) {
            await save({status:'failed',error:{name:error.name,message:error.message}},job);continue;
          }
          onEvent({type:'started',job:job.id,seed:job.seed,treatment:job.treatment,ticks:job.ticks});
          const result=await new Promise(resolve=>{
            let settled=false;
            const finish=value=>{
              if(settled)return;settled=true;clearTimeout(timer);
              worker.off('message',message);worker.off('error',error);worker.off('exit',exit);signal?.removeEventListener('abort',interrupt);resolve(value);
            };
            const message=value=>finish(value.id===job.id?value:{status:'failed',error:{name:'ProtocolError',message:'Unexpected worker job ID'}});
            const error=e=>finish({status:'failed',error:{name:e.name,message:e.message}});
            const exit=code=>finish({status:'failed',error:{name:'WorkerExit',message:`Worker exited ${code}`}});
            const interrupt=()=>finish(null);
            const timer=setTimeout(()=>finish({status:'failed',error:{name:'Timeout',message:'Manifest wall-time limit exceeded'}}),manifest.resources.maxJobSeconds*1000);
            worker.once('message',message);worker.once('error',error);worker.once('exit',exit);signal?.addEventListener('abort',interrupt,{once:true});
            if(cancelled)finish(null);else worker.postMessage(job);
          });
          if(!result){await worker.terminate();worker=null;break;}
          if(result.status==='failed'){await worker.terminate();worker=null;}
          try{await save(result,job);}catch(error){storageError=error;break;}
        }
      } catch(error){storageError??=error;}
      finally {if(worker)await worker.terminate();}
    }
    try{await Promise.all(Array.from({length:Math.min(workers,queue.length)},lane));}
    finally{signal?.removeEventListener('abort',abort);}
    if(storageError)throw storageError;
    const summary=summarize(manifest,jobs,[...records.values()],metadata.requestedBlocks);
    await atomicJson(join(directory,'summary.json'),summary);
    Object.assign(metadata.invocations.at(-1),{finishedAt:new Date().toISOString(),completed,failed,cancelled});
    await atomicJson(metadataPath,metadata);
    const totalFailed=jobs.filter(job=>records.get(job.id)?.status==='failed').length;
    const totalMissing=jobs.filter(job=>!records.has(job.id)).length;
    const result={directory,executed:completed+failed,completed,failed,totalFailed,totalMissing,
      complete:totalFailed===0&&totalMissing===0,cancelled,
      remaining:candidates.length-completed-failed,skipped:requested.length-candidates.length,summary};
    onEvent({type:'finished',...result,summary:undefined});return result;
  } finally {await release();}
}
