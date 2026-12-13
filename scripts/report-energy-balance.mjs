import{readFile,readdir}from'node:fs/promises';
const dir=process.argv[2];if(!dir)throw Error('Explicit directory required');
const meta=JSON.parse(await readFile(`${dir}/batch.json`)),rows=[];
for(const f of await readdir(`${dir}/runs`)){
 const r=JSON.parse(await readFile(`${dir}/runs/${f}`));if(r.status!=='completed')throw Error('Incomplete/failed record must not be dropped');
 const o=r.outcome,sum=v=>Object.values(v??{}).reduce((a,b)=>a+b,0);
 rows.push({seed:r.job.seed,arm:r.job.treatment,hunger:o.hungerPer1000,deaths:o.starvationDeaths,ageDeaths:o.ageDeaths,
  organismTicks:o.organismTicks,bonds:o.bondTicks,finalPopulation:o.finalPopulation,finalBonds:o.finalBonds,births:o.births,
  longestLineage:o.longestLineageTicks,income:sum(o.incomeByKind),expenses:sum(o.expenseByKind),losses:sum(o.lossesByKind),
  incomeByKind:o.incomeByKind,expenseByKind:o.expenseByKind,lossesByKind:o.lossesByKind,
  overflowFraction:(o.lossesByKind?.capacityOverflow??0)/Math.max(1,sum(o.incomeByKind)),cpuMs:r.cost.threadCpuMs});
}
const sum=(rs,k)=>rs.reduce((v,r)=>v+r[k],0),rate=rs=>sum(rs,'deaths')/Math.max(1,sum(rs,'organismTicks'));
const gates=[];
for(const arm of ['partial','move85','provision3']){
 if(!meta.manifest.treatments.some(t=>t.id===arm))continue;
 const a=rows.filter(r=>r.arm==='baseline'),b=rows.filter(r=>r.arm===arm);
 const complete=a.length===3&&b.length===3&&a.every(r=>b.filter(s=>s.seed===r.seed).length===1);
 if(!complete){gates.push({arm,complete:false,passes:false});continue;}
 const wins=complete?b.filter(r=>r.hunger<a.find(s=>s.seed===r.seed).hunger).length:0;
 const hungerRatio=rate(a)?rate(b)/rate(a):rate(b)?Infinity:1;
 const bondRatio=sum(b,'bonds')/Math.max(1,sum(a,'bonds')),populationRatio=sum(b,'finalPopulation')/Math.max(1,sum(a,'finalPopulation'));
 const severe=complete&&b.some(r=>r.finalPopulation===0||r.hunger>a.find(s=>s.seed===r.seed).hunger*1.25);
 gates.push({arm,complete,wins,hungerRatio:Number.isFinite(hungerRatio)?hungerRatio:'infinite',bondRatio,populationRatio,severe,
  passes:complete&&wins>=2&&hungerRatio<=.95&&bondRatio>=.95&&populationRatio>=.8&&!severe});
}
console.log(JSON.stringify({sourceHash:meta.sourceHash,completed:rows.length,rows:rows.sort((a,b)=>a.seed-b.seed||a.arm.localeCompare(b.arm)),gates},null,2));
