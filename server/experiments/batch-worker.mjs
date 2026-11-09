import {parentPort} from 'node:worker_threads';
import {runJob} from './batch-job.mjs';
parentPort.on('message',job=>{
  try{parentPort.postMessage({id:job.id,status:'completed',...runJob(job)});}
  catch(error){parentPort.postMessage({id:job.id,status:'failed',error:{name:error.name,message:error.message,stack:error.stack?.slice(0,6000)}});}
});
