import {readdir,readFile} from 'node:fs/promises';
import {digest} from '../server/experiments/batch-manifest.mjs';
async function find(dir){
 for(const f of await readdir(`${dir}/runs`)){
  const r=JSON.parse(await readFile(`${dir}/runs/${f}`));
  if(r.job.seed===713317&&r.job.treatment==='partial'&&r.status==='completed')return r;
 }
 throw Error(`Completed replay/reference not found: ${dir}`);
}
const a=await find(process.argv[2]),b=await find(process.argv[3]);
if(a.outcomeDigest!==b.outcomeDigest){
 const differences=Object.keys(a.outcome).filter(k=>digest(a.outcome[k])!==digest(b.outcome[k]));
 throw Error(`Replay differs in ${differences.join(', ')}`);
}
console.log(JSON.stringify({seed:713317,exactOutcomeDigest:true,oldCpuMs:a.cost.threadCpuMs,newCpuMs:b.cost.threadCpuMs,
 oldWallMs:a.cost.wallMs,newWallMs:b.cost.wallMs,note:'Same biological outcome, technical replay not another independent seed; CPU costs are not watts.'}));
