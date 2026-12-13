import {readFile,readdir} from 'node:fs/promises';
const dir=process.argv[2];if(!dir)throw Error('Explicit batch directory required');
const meta=JSON.parse(await readFile(`${dir}/batch.json`)),rows=[];
for(const f of await readdir(`${dir}/runs`)){
 const r=JSON.parse(await readFile(`${dir}/runs/${f}`));if(r.status!=='completed')throw Error('Failed outcome must be reported, not dropped');
 const o=r.outcome;rows.push({seed:r.job.seed,arm:r.job.treatment,deaths:o.starvationDeaths,exposure:o.organismTicks,
  hunger:o.hungerPer1000,bondTicks:o.bondTicks,useful:o.messageUseful,cost:o.communicationCost,
  finalBonds:o.finalBonds,cpuMs:r.cost.threadCpuMs,residual:Math.max(o.maxPantryResidual,o.maxCargoResidual)});
}
const sum=(rs,k)=>rs.reduce((v,r)=>v+r[k],0),rate=rs=>sum(rs,'deaths')/Math.max(1,sum(rs,'exposure'));
const comparisons=[];
for(const candidate of ['scheduled64','positive16']){
 const a=rows.filter(r=>r.arm==='scheduled16'),b=rows.filter(r=>r.arm===candidate);
 const complete=a.length===3&&b.length===3&&a.every(r=>b.filter(s=>s.seed===r.seed).length===1);
 const wins=complete?b.filter(r=>r.hunger<a.find(s=>s.seed===r.seed).hunger).length:0;
 const bondRatio=sum(b,'bondTicks')/Math.max(1,sum(a,'bondTicks'));
 comparisons.push({candidate,complete,wins,controlHunger:rate(a)*1000,candidateHunger:rate(b)*1000,bondRatio,
  controlSignalCost:sum(a,'cost'),candidateSignalCost:sum(b,'cost'),controlUseful:sum(a,'useful'),candidateUseful:sum(b,'useful'),
  passes:complete&&wins>=2&&rate(b)<rate(a)&&bondRatio>=.95});
}
console.log(JSON.stringify({sourceHash:meta.sourceHash,completed:rows.length,rows:rows.sort((a,b)=>a.seed-b.seed||a.arm.localeCompare(b.arm)),comparisons},null,2));
