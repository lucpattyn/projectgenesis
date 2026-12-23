import {readFile,writeFile,mkdir,open,rename,stat} from 'node:fs/promises';
import {resolve,dirname,join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {reviewEvidence,heuristicReview,reviewRequest,parseReview} from '../server/daily-review.mjs';
try{process.loadEnvFile('.env.local');}catch(error){if(error.code!=='ENOENT')throw error;}
const local=new Date(),day=[local.getFullYear(),String(local.getMonth()+1).padStart(2,'0'),String(local.getDate()).padStart(2,'0')].join('-');
const id=`daily-${day}`,dry=process.argv.includes('--dry-run');
const directory=dirname(resolve(process.env.GENESIS_CHECKPOINT_PATH??'data/mac-lab/ecosystem-world.checkpoint.json'));
await mkdir(join(directory,'daily-claims'),{recursive:true});
if(!dry) {
 try{const claim=await open(join(directory,'daily-claims',day+'.json'),'wx',0o600);await claim.writeFile(JSON.stringify({day,attemptedAt:new Date().toISOString()}));await claim.close();}
 catch(error){if(error.code==='EEXIST'){console.log('Daily review already attempted; no API call.');process.exit(0);}throw error;}
}
async function atomic(path,value) {const next=path+'.'+randomUUID()+'.next';await writeFile(next,JSON.stringify(value,null,2),{mode:0o600});await rename(next,path);}
let status='offline',error=null,usage=null,proposal=null,evidence=null;
try {
 const port=Number(process.env.PORT??3000);if(!Number.isSafeInteger(port)||port<1||port>65535)throw Error('Invalid local server port');
 const response=await fetch(`http://127.0.0.1:${port}/api/state?view=viewer`,{signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Error('Local evidence request failed');
 const text=await response.text();if(text.length>8_000_000)throw Error('Evidence too large');
 const state=JSON.parse(text);if(!state.reincarnation?.ecosystemLab)throw Error('Expected ecosystem lab server');
 evidence=reviewEvidence(state);proposal=heuristicReview(evidence,id);
 if(!dry&&process.env.GENESIS_DAILY_AI==='1') {
  if(!process.env.OPENAI_API_KEY||!process.env.GENESIS_REVIEW_MODEL)throw Error('AI mode requires OPENAI_API_KEY and GENESIS_REVIEW_MODEL');
  const ai=await fetch('https://api.openai.com/v1/responses',{method:'POST',signal:AbortSignal.timeout(90000),
   headers:{'Authorization':`Bearer ${process.env.OPENAI_API_KEY}`,'Content-Type':'application/json'},
   body:JSON.stringify(reviewRequest(evidence,process.env.GENESIS_REVIEW_MODEL))});
  if(!ai.ok)throw Error(`AI request failed with HTTP ${ai.status}`);
  const raw=await ai.text();if(raw.length>250000)throw Error('AI response too large');
  const result=JSON.parse(raw);proposal=parseReview(result,id);usage=result.usage??null;status='ai';
 }
}catch(e){error=e.message;status=proposal?'offline-fallback':'error';}
const report={day,time:new Date().toISOString(),status,error,model:status==='ai'?process.env.GENESIS_REVIEW_MODEL:null,usage,evidence,proposal};
if(dry){console.log(JSON.stringify(report,null,2));process.exit(status==='error'?1:0);}
await atomic(join(directory,'daily-review-latest.json'),report);
if(proposal)await atomic(join(directory,'daily-proposal.json'),proposal);
const log=join(directory,'daily-reviews.jsonl');
try{if((await stat(log)).size>5_000_000)await rename(log,log+'.previous');}catch(e){if(e.code!=='ENOENT')throw e;}
const handle=await open(log,'a',0o600);await handle.writeFile(JSON.stringify(report)+'\n');await handle.close();
console.log(JSON.stringify({day,status,error,proposalId:proposal?.id??null}));
process.exit(status==='error'?1:0);
