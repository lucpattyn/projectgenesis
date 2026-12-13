import {createSeededRandom} from '../simulation/utils.js';
const mean=values=>values.reduce((a,b)=>a+b,0)/values.length;
export function pairedEstimate(values) {
  if(!values.length)return {n:0,meanDifference:null,bootstrap95:null};
  const estimate=mean(values);
  if(values.length<2)return {n:values.length,meanDifference:estimate,bootstrap95:null};
  const random=createSeededRandom(426291),draws=[];
  for(let i=0;i<2000;i++)draws.push(mean(values.map(()=>values[Math.floor(random()*values.length)])));
  draws.sort((a,b)=>a-b);
  return {n:values.length,meanDifference:estimate,bootstrap95:[draws[49],draws[1949]]};
}
export function summarize(manifest,jobs,records,requestedBlocks) {
  const metrics=['bondTicks','finalBonds','totalDeaths','starvationDeaths','ageDeaths','births','longestLineageTicks',
    'lineagesOutlivingFounders','longestMotifTicks','operatingExpense','pantryFed','pantryBondFuel',
    'messagesSent','communicationCost','cargoCommitted','messageArrived','messageUseful','messageFulfilled','policyBirthInheritances','policyCycleInheritances','policyMutations','contactBanked','reserveContacts','wasteCaptured','wasteCaptureCost',
    'organismTicks','hungerPer1000','fastPantryFed','nurseryFood','nurseryBirths','nurserySurvived50','nurseryDiedBefore50','nurseryCensored',
    'nurseryAfterParentDeath50','nurseryAfterAgeDeath50','nurseryHandoverCensored','nurseryMissingParent',
    'experienceFeedback','experienceAdmitted','experienceOrdinaryAdmitted','experienceCost','experienceInherited','experienceShared','experienceChoices','experienceBiasedChoices',
    'experienceCommittedBirths','experienceBirthSurvived50','experienceBirthDiedBefore50','experienceBirthCensored',
    'experienceSquaredError','experienceMeanSquaredError','experienceAbandonedDeath'];
  const byId=new Map(records.map(r=>[r.job.id,r])),groups=[];
  for(const block of requestedBlocks)for(const ticks of manifest.horizons) {
    const planned=jobs.filter(job=>job.block===block&&job.ticks===ticks);
    const treatments=manifest.treatments.map(treatment=>{
      const assigned=planned.filter(job=>job.treatment===treatment.id),results=assigned.map(job=>byId.get(job.id));
      const complete=results.filter(r=>r?.status==='completed');
      return {id:treatment.id,planned:assigned.length,completed:complete.length,failed:results.filter(r=>r?.status==='failed').length,
        missing:results.filter(r=>!r).length,means:Object.fromEntries(metrics.map(key=>[key,complete.length?mean(complete.map(r=>r.outcome[key])):null]))};
    });
    const pairs=manifest.treatments.filter(t=>t.id!==manifest.control).map(treatment=>{
      const values=Object.fromEntries(metrics.map(key=>[key,[]])),missingSeeds=[];
      for(const seed of manifest.seedBlocks[block]) {
        const ref=planned.find(j=>j.seed===seed&&j.treatment===manifest.control);
        const other=planned.find(j=>j.seed===seed&&j.treatment===treatment.id);
        const a=byId.get(ref.id),b=byId.get(other.id);
        if(a?.status!=='completed'||b?.status!=='completed'){missingSeeds.push(seed);continue;}
        for(const key of metrics)values[key].push(b.outcome[key]-a.outcome[key]);
      }
      return {treatment:treatment.id,control:manifest.control,direction:'treatment minus control',missingSeeds,
        metrics:Object.fromEntries(metrics.map(key=>[key,pairedEstimate(values[key])]))};
    });
    groups.push({block,ticks,treatments,pairs});
  }
  return {schemaVersion:1,question:manifest.question,primaryMetric:manifest.primaryMetric,groups,
    unrequestedBlocks:Object.keys(manifest.seedBlocks).filter(block=>!requestedBlocks.includes(block)),
    warning:'Seeds are the paired units, not ticks, motifs or workers. Screening and validation are separate. Percentile bootstrap intervals (2000 fixed-RNG resamples) are descriptive, especially at small n; no multiple-comparison correction or general survival/intelligence claim. Missing/failed runs are explicit; no unpaired imputation. Runtime costs are not electrical energy.'};
}
