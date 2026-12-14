import {Worker} from 'node:worker_threads';
import {validationState,acceptValidation} from './simulation/lab-validation.js';
export function validationRunner(controller,onResult) {
 let worker=null,timeout=null,stopped=false;
 async function pump() {
  if(stopped||worker||!controller.validatedLab)return;
  const state=validationState(controller),job=state.queue[0];if(!job)return;
  const current=new Worker(new URL('./experiments/lab-evaluator-worker.mjs',import.meta.url),{workerData:job,execArgv:[],resourceLimits:{maxOldGenerationSizeMb:384}});
  worker=current;let answered=false;
  const fail=error=>{
   if(answered||stopped)return;answered=true;
   job.failures=(job.failures??0)+1;
   state.lastError=String(error.message??error).slice(0,500);
   if(job.failures>=3){state.queue=state.queue.filter(j=>j.id!==job.id);state.results.push({id:job.id,status:'error',error:state.lastError});state.results=state.results.slice(-24);}
   Promise.resolve(onResult({id:job.id,status:'error',error:state.lastError})).catch(console.error);
  };
  timeout=setTimeout(()=>{fail(Error('Evaluation exceeded 15 minutes'));current.terminate();},15*60*1000);
  current.on('message',pairs=>{
   if(stopped||answered)return;answered=true;
   const result=acceptValidation(controller,job,pairs);
   Promise.resolve(onResult(result)).catch(console.error);
  });
  current.on('error',fail);
  current.on('exit',code=>{clearTimeout(timeout);if(!answered)fail(Error(`Evaluation worker exited ${code}`));if(worker===current)worker=null;});
 }
 const timer=setInterval(()=>{pump().catch(console.error);},1000);timer.unref();
 return {async stop(){stopped=true;clearInterval(timer);clearTimeout(timeout);if(worker)await worker.terminate();}};
}
