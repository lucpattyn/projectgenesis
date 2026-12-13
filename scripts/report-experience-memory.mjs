import {readFile,readdir} from 'node:fs/promises';
import {join} from 'node:path';
const directory=process.argv[2];if(!directory)throw new Error('Pass a batch output directory');
const batch=JSON.parse(await readFile(join(directory,'batch.json'),'utf8'));
const results=[];
for(const name of (await readdir(join(directory,'runs'))).filter(n=>n.endsWith('.json'))){
 const record=JSON.parse(await readFile(join(directory,'runs',name),'utf8'));
 if(record.status!=='completed'){results.push({seed:record.job.seed,treatment:record.job.treatment,status:record.status});continue;}
 const o=record.outcome,n=o.experienceFeedback;
 results.push({seed:record.job.seed,treatment:record.job.treatment,ticks:record.job.ticks,status:record.status,
  longest:o.longestLineageTicks,bondTicks:o.bondTicks,hunger:o.starvationDeaths,organismTicks:o.organismTicks,hungerPer1000:o.hungerPer1000,
  finalPopulation:o.finalPopulation,finalBonds:o.finalBonds,lessons:n,plans:o.experienceChoices,changedPlans:o.experienceBiasedChoices,
  inherited:o.experienceInherited,shared:o.experienceShared,ordinaryAdmitted:o.experienceOrdinaryAdmitted??0,fees:o.experienceCost,
  modelMSE:n?o.experienceSquaredError/n:null,meanMSE:n?o.experienceMeanSquaredError/n:null,
  cpuMs:record.cost.threadCpuMs,wallMs:record.cost.wallMs,
  cycleCensored:o.cycles.reduce((v,c)=>v+(c.outgoingExperience?.pending??0),0),
  pending:o.finalExperienceMemory?.pending??0,deathAbandoned:o.experienceAbandonedDeath});
}
results.sort((a,b)=>a.seed-b.seed||a.treatment.localeCompare(b.treatment));
console.log(JSON.stringify({sourceHash:batch.sourceHash,manifest:batch.manifest.id,results},null,2));
