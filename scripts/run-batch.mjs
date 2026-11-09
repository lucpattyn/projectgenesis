import {readFile} from 'node:fs/promises';
import {runBatch} from '../server/experiments/batch-runner.mjs';
const args=process.argv.slice(2),options={};
for(let i=0;i<args.length;i++) {
  const key=args[i];
  if(['--retry-failed','--recover-lock'].includes(key))options[key]=true;
  else if(['--manifest','--out','--workers','--block','--max-jobs'].includes(key)) {
    if(!args[i+1]||args[i+1].startsWith('--'))throw new Error(`Missing value: ${key}`);options[key]=args[++i];
  } else throw new Error(`Unknown option: ${key}`);
}
if(!options['--manifest']||!options['--out'])throw new Error('Usage: node scripts/run-batch.mjs --manifest <json> --out <directory> [--workers 1] [--block screening|validation|all]');
const manifest=JSON.parse(await readFile(options['--manifest'],'utf8')),abort=new AbortController();
process.once('SIGINT',()=>abort.abort());process.once('SIGTERM',()=>abort.abort());
const result=await runBatch(manifest,{outDir:options['--out'],workers:Number(options['--workers']??1),
  blocks:options['--block']==='all'?Object.keys(manifest.seedBlocks):[options['--block']??'screening'],
  maxJobs:options['--max-jobs']===undefined?Infinity:Number(options['--max-jobs']),
  retryFailed:options['--retry-failed']??false,recoverLock:options['--recover-lock']??false,
  signal:abort.signal,onEvent:event=>console.log(JSON.stringify(event))});
if(result.totalFailed)process.exitCode=1;if(result.cancelled)process.exitCode=130;
