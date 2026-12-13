import {readFile,readdir} from 'node:fs/promises';
const directory=process.argv[2];if(!directory)throw Error('Explicit result directory required');
const meta=JSON.parse(await readFile(`${directory}/batch.json`));
const rows=[];
for(const file of await readdir(`${directory}/runs`)) {
 const r=JSON.parse(await readFile(`${directory}/runs/${file}`));
 if(r.status!=='completed')throw Error('A failed run cannot be silently dropped');
 const o=r.outcome;
 rows.push({seed:r.job.seed,arm:r.job.treatment,block:r.job.block,hunger:o.hungerPer1000,
  deaths:o.starvationDeaths,organismTicks:o.organismTicks,bondTicks:o.bondTicks,
  critical:o.deliveryCriticalTicks,reachable:o.deliveryCriticalWithReachableStock,adjacent:o.deliveryCriticalWithAdjacentStock,
  useful:o.messageUseful,communicationCost:o.communicationCost,finalBonds:o.finalBonds,
  residual:Math.max(o.maxPantryResidual,o.maxCargoResidual),cpuMs:r.cost.threadCpuMs});
}
const seeds=[...new Set(rows.map(r=>r.seed))].sort((a,b)=>a-b),sum=(rs,k)=>rs.reduce((v,r)=>v+r[k],0);
const comparisons=[];
for(const [control,candidate] of [['reference','urgent'],['messages','urgent-messages']]) {
 const a=rows.filter(r=>r.arm===control),b=rows.filter(r=>r.arm===candidate);
 const complete=seeds.length===3&&a.length===3&&b.length===3&&seeds.every(seed=>a.filter(r=>r.seed===seed).length===1&&b.filter(r=>r.seed===seed).length===1);
 const burden=rs=>sum(rs,'deaths')/Math.max(1,sum(rs,'organismTicks'));
 const exposure=rs=>sum(rs,'reachable')/Math.max(1,sum(rs,'organismTicks'));
 const wins=complete?seeds.filter(seed=>b.find(r=>r.seed===seed).hunger<a.find(r=>r.seed===seed).hunger).length:0;
 const ratio=sum(b,'bondTicks')/Math.max(1,sum(a,'bondTicks'));
 comparisons.push({control,candidate,complete,hungerWins:wins,controlHunger:burden(a)*1000,candidateHunger:burden(b)*1000,
  bondRatio:ratio,controlCriticalWithStock:exposure(a),candidateCriticalWithStock:exposure(b),
  passes:complete&&wins>=2&&ratio>=.95&&exposure(b)<=exposure(a)});
}
console.log(JSON.stringify({sourceHash:meta.sourceHash,completed:rows.length,rows:rows.sort((a,b)=>a.seed-b.seed||a.arm.localeCompare(b.arm)),comparisons},null,2));
