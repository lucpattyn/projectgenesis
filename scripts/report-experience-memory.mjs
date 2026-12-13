import {readFile,readdir} from 'node:fs/promises';
import {join} from 'node:path';
const directory=process.argv[2];if(!directory)throw new Error('Pass a batch output directory');
const batch=JSON.parse(await readFile(join(directory,'batch.json'),'utf8'));
const results=[];
for(const name of (await readdir(join(directory,'runs'))).filter(n=>n.endsWith('.json'))){
 const record=JSON.parse(await readFile(join(directory,'runs',name),'utf8'));
 if(record.status!=='completed'){results.push({block:record.job.block,seed:record.job.seed,treatment:record.job.treatment,status:record.status});continue;}
 const o=record.outcome,n=o.experienceFeedback;
 const mode=batch.manifest.treatments.find(t=>t.id===record.job.treatment)?.overrides['bond.experienceMemory.mode']??'off';
 results.push({block:record.job.block,seed:record.job.seed,treatment:record.job.treatment,ticks:record.job.ticks,status:record.status,
  longest:o.longestLineageTicks,bondTicks:o.bondTicks,hunger:o.starvationDeaths,organismTicks:o.organismTicks,hungerPer1000:o.hungerPer1000,
  finalPopulation:o.finalPopulation,finalBonds:o.finalBonds,lessons:n,plans:o.experienceChoices,changedPlans:o.experienceBiasedChoices,
  committedBirths:o.experienceCommittedBirths??null,changedBirthSurvived50:o.experienceBirthSurvived50??null,
  inherited:o.experienceInherited,shared:o.experienceShared,ordinaryAdmitted:o.experienceOrdinaryAdmitted??0,fees:o.experienceCost,
  feedbackTargetMSE:n?o.experienceSquaredError/n:null,feedbackMeanMSE:n?o.experienceMeanSquaredError/n:null,
  targetType:mode==='permuted'?'mismatched control labels, NOT truthful accuracy':'observed local outcomes',
  cpuMs:record.cost.threadCpuMs,wallMs:record.cost.wallMs,
  cycleCensored:o.cycles.reduce((v,c)=>v+(c.outgoingExperience?.pending??0),0),
  pending:o.finalExperienceMemory?.pending??0,deathAbandoned:o.experienceAbandonedDeath});
}
results.sort((a,b)=>a.seed-b.seed||a.treatment.localeCompare(b.treatment));
const mean=(rows,key)=>rows.reduce((sum,r)=>sum+r[key],0)/rows.length;
const comparisons=[];
for(const block of batch.requestedBlocks)for(const ticks of batch.manifest.horizons)for(const treatment of batch.manifest.treatments.filter(t=>t.id!==batch.manifest.control)){
 const pairs=[];
 for(const seed of batch.manifest.seedBlocks[block]){
  const a=results.find(r=>r.block===block&&r.seed===seed&&r.ticks===ticks&&r.treatment===batch.manifest.control&&r.status==='completed');
  const b=results.find(r=>r.block===block&&r.seed===seed&&r.ticks===ticks&&r.treatment===treatment.id&&r.status==='completed');
  if(a&&b)pairs.push({a,b});
 }
 if(!pairs.length)continue;
 const a=pairs.map(p=>p.a),b=pairs.map(p=>p.b);
 const primaryRatio=mean(b,'longest')/mean(a,'longest'),bondRatio=mean(b,'bondTicks')/mean(a,'bondTicks');
 const hungerRate=rows=>rows.reduce((v,r)=>v+r.hunger,0)/Math.max(1,rows.reduce((v,r)=>v+r.organismTicks,0));
 const baseHunger=hungerRate(a),newHunger=hungerRate(b),hungerRatio=baseHunger?newHunger/baseHunger:newHunger?Infinity:1;
 const wins=pairs.filter(p=>p.b.longest>p.a.longest).length,worstPrimaryRatio=Math.min(...pairs.map(p=>p.b.longest/p.a.longest));
 const complete=pairs.length===batch.manifest.seedBlocks[block].length;
 comparisons.push({block,treatment:treatment.id,control:batch.manifest.control,ticks,pairedSeeds:pairs.length,complete,
  primaryRatio,bondRatio,hungerRatio:Number.isFinite(hungerRatio)?hungerRatio:'infinite',wins,worstPrimaryRatio,
  exploratoryGate:complete&&primaryRatio>=1.05&&wins>=2&&worstPrimaryRatio>=.8&&bondRatio>=.95&&hungerRatio<=1.05});
}
console.log(JSON.stringify({sourceHash:batch.sourceHash,manifest:batch.manifest.id,results,comparisons,
 warning:'Exploratory screen gates only; no multiple-comparison correction or general survival/intelligence claim. Missing pairs cannot pass.'},null,2));
