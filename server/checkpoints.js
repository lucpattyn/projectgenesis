import {serialize,deserialize} from 'node:v8';
import {createHash,randomUUID} from 'node:crypto';
import {readFile,readdir,mkdir,open,rename,unlink,stat} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createSeededRandom} from './simulation/utils.js';
import {World} from './simulation/world.js';
import {Organism} from './simulation/organism.js';
import {ReincarnationController} from './simulation/reincarnation.js';

const VERSION=1,MAX_BYTES=128*1024*1024;
const runtimeKeys=new Set(['generatorEngine','genomeEngine','brainGenerator','brainExecutor','mutationEngine',
  'timer','random','step','lastTickTime','fpsEstimate']);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');

// Code compatibility is intentionally strict. A different simulation source
// requires an explicit migration, never a best-effort change of world physics.
export async function checkpointFingerprint() {
  const directory=fileURLToPath(new URL('./simulation/',import.meta.url));
  const names=(await readdir(directory)).filter(name=>name.endsWith('.js')).sort();
  const digest=createHash('sha256');
  for(const name of names){digest.update(name);digest.update((await readFile(join(directory,name),'utf8')).replaceAll('\r\n','\n'));}
  digest.update((await readFile(new URL('./checkpoints.js',import.meta.url),'utf8')).replaceAll('\r\n','\n'));
  digest.update((await readFile(new URL('./index.js',import.meta.url),'utf8')).replaceAll('\r\n','\n'));
  for(const name of ['lab-validation-runner.mjs','experiments/lab-evaluator.mjs','experiments/lab-evaluator-worker.mjs','daily-review.mjs'])
    digest.update((await readFile(new URL(name,import.meta.url),'utf8')).replaceAll('\r\n','\n'));
  return digest.digest('hex');
}

function stateGraph(value,random,seen=new Map(),path='$') {
  if(typeof value==='function'&&typeof value.getState==='function'&&typeof value.setState==='function') {
    if(seen.has(value))return seen.get(value);
    const marker={__genesisCheckpointRng_v1:true,state:value.getState()};seen.set(value,marker);return marker;
  }
  if(value===null || typeof value!=='object') {
    if(typeof value==='function' || typeof value==='symbol')throw new Error(`Unsupported checkpoint state at ${path}`);
    return value;
  }
  if(seen.has(value))return seen.get(value);
  const allowed=[Object.prototype,Array.prototype,Map.prototype,Set.prototype,World.prototype,Organism.prototype,ReincarnationController.prototype,null];
  if(!allowed.includes(Object.getPrototypeOf(value)))throw new Error(`Unsupported checkpoint object type at ${path}`);
  const out=value instanceof Map?new Map():value instanceof Set?new Set():Array.isArray(value)?[]:{};
  seen.set(value,out);
  if(value instanceof Map)for(const [k,v] of value)out.set(stateGraph(k,random,seen,`${path}.key`),stateGraph(v,random,seen,`${path}.map[${String(k)}]`));
  else if(value instanceof Set)for(const v of value)out.add(stateGraph(v,random,seen,`${path}.set`));
  else for(const [key,v] of Object.entries(value)) {
    out[key]=stateGraph(v,random,seen,`${path}.${key}`);
  }
  return out;
}

export function captureCheckpoint(simulation,controller,fingerprint) {
  if(typeof simulation.random.getState!=='function')throw new Error('RNG cannot be checkpointed');
  const own=Object.fromEntries(Object.entries(simulation).filter(([key])=>!runtimeKeys.has(key)));
  const state=stateGraph({simulation:own,controller,random:simulation.random},simulation.random);
  state.randomState=simulation.random.getState();
  const bytes=serialize(state);
  const envelope={format:'genesis-checkpoint',version:VERSION,nodeMajor:process.versions.node.split('.')[0],
    fingerprint,createdAt:new Date().toISOString(),sha256:hash(bytes),payload:bytes.toString('base64')};
  return JSON.stringify(envelope);
}

export function decodeCheckpoint(text,fingerprint) {
  if(Buffer.byteLength(text)>MAX_BYTES)throw new Error('Checkpoint exceeds size limit');
  const envelope=JSON.parse(text);
  if(envelope.format!=='genesis-checkpoint'||envelope.version!==VERSION)throw new Error('Unsupported checkpoint format');
  if(envelope.nodeMajor!==process.versions.node.split('.')[0])throw new Error('Checkpoint Node major is incompatible');
  if(envelope.fingerprint!==fingerprint)throw new Error('Checkpoint simulation code is incompatible; migration required');
  if(typeof envelope.payload!=='string')throw new Error('Checkpoint payload missing');
  const bytes=Buffer.from(envelope.payload,'base64');
  if(hash(bytes)!==envelope.sha256)throw new Error('Checkpoint checksum mismatch');
  const state=deserialize(bytes);
  if(!state.simulation||!state.controller||!Array.isArray(state.simulation.organisms)
    ||!(state.simulation.bonds instanceof Map)||!state.simulation.world)throw new Error('Checkpoint state incomplete');
  const rng=createSeededRandom(0);rng.setState(state.randomState);
  return state;
}

function reviveRandoms(value,seen=new Map()) {
  if(value===null||typeof value!=='object')return value;
  if(seen.has(value))return seen.get(value);
  if(value.__genesisCheckpointRng_v1===true) {
    const random=createSeededRandom(0);random.setState(value.state);seen.set(value,random);return random;
  }
  seen.set(value,value);
  if(value instanceof Map) {
    const entries=[...value];value.clear();
    for(const [key,item] of entries)value.set(reviveRandoms(key,seen),reviveRandoms(item,seen));
  } else if(value instanceof Set) {
    const entries=[...value];value.clear();for(const item of entries)value.add(reviveRandoms(item,seen));
  } else for(const key of Object.keys(value))value[key]=reviveRandoms(value[key],seen);
  return value;
}

export function restoreCheckpoint(simulation,controller,state) {
  state=reviveRandoms(deserialize(serialize(state)));
  const random=state.random;
  if(typeof random!=='function'||random.getState()!==state.randomState)throw new Error('Checkpoint main RNG is inconsistent');
  simulation.stop();
  for(const key of Object.keys(simulation))if(!runtimeKeys.has(key))delete simulation[key];
  Object.assign(simulation,state.simulation);simulation.random=random;
  Object.setPrototypeOf(simulation.world,World.prototype);simulation.world.random=random;
  for(const member of simulation.organisms){Object.setPrototypeOf(member,Organism.prototype);member.random=random;}
  // Environment layers are aliases in the original graph and remain aliases
  // through V8 serialization; similarly caches may reference actual members.
  for(const key of Object.keys(controller))delete controller[key];
  Object.assign(controller,state.controller);
  simulation.timer=null;simulation.lastTickTime=Date.now();simulation.fpsEstimate=0;
}

async function readChecked(path,fingerprint) {
  if((await stat(path)).size>MAX_BYTES)throw new Error('Checkpoint exceeds size limit');
  return decodeCheckpoint(await readFile(path,'utf8'),fingerprint);
}

export async function loadCheckpoint(path,fingerprint) {
  try{return {state:await readChecked(path,fingerprint),source:path};}
  catch(error) {
    try{return {state:await readChecked(`${path}.previous`,fingerprint),source:`${path}.previous`};}
    catch(previous) {
      if(error.code==='ENOENT'&&previous.code==='ENOENT')return null;
      throw new Error(`Cannot resume checkpoint: ${error.message}; previous: ${previous.message}`);
    }
  }
}

async function atomicWrite(path,text) {
  const temporary=`${path}.next-${randomUUID()}`;
  try {
    const handle=await open(temporary,'wx',0o600);
    try{await handle.writeFile(text,'utf8');await handle.sync();}finally{await handle.close();}
    await rename(temporary,path);
  } finally {await unlink(temporary).catch(error=>{if(error.code!=='ENOENT')throw error;});}
}

export function checkpointWriter(path,fingerprint) {
  let running=null,pending=null;
  const status={enabled:true,path,saved:0,lastError:null,lastSavedAt:null};
  async function drain() {
    await mkdir(dirname(path),{recursive:true});
    while(pending!==null) {
      const text=pending;pending=null;
      // Never overwrite a good recovery copy with an already-corrupt primary.
      let old=null;
      try{old=await readFile(path,'utf8');decodeCheckpoint(old,fingerprint);}
      catch(error){if(error.code!=='ENOENT')old=null;}
      if(old!==null)await atomicWrite(`${path}.previous`,old);
      await atomicWrite(path,text);
      status.saved++;status.lastSavedAt=new Date().toISOString();status.lastError=null;
    }
  }
  return {
    status,
    save(text) {
      decodeCheckpoint(text,fingerprint);
      pending=text; // At most one newer immutable snapshot waits behind the write.
      if(!running)running=Promise.resolve().then(async()=>{
        try{await drain();}catch(error){status.lastError=error.message;throw error;}
        finally{running=null;}
      });
      return running;
    },
    async flush(){while(running)await running;}
  };
}
