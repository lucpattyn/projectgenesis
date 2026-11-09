import {readFile,readdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {digest,jobsFor} from '../server/experiments/batch-manifest.mjs';
import {pairedEstimate} from '../server/experiments/batch-summary.mjs';

// Explicit 2x2 design: contact harvesting (A), fast-loop circulation (B).
// Never pool unmatched seeds or treat ticks/components as replicates.
export function factorialReport(metadata,records) {
 if(metadata.manifestHash!==digest(metadata.manifest))throw new Error('Invalid manifest digest');
 const arms=['reference','no-contact','no-circulation','neither'];
 const planned=jobsFor(metadata.manifest,metadata.requestedBlocks);
 if(metadata.manifest.treatments.length!==4||!arms.every(id=>metadata.manifest.treatments.some(t=>t.id===id)))
  throw new Error('Expected declared four-arm contact/circulation study');
 const expected={reference:[true,true],'no-contact':[false,true],'no-circulation':[true,false],neither:[false,false]};
 for(const treatment of metadata.manifest.treatments){const o=treatment.overrides??{},a=o['bond.organismHarvest.enabled']??true,
  b=o['bond.loopCirculation.enabled']??true,c=o['bond.loopCirculation.closureEnabled']??true;
  if(a!==expected[treatment.id][0]||b!==expected[treatment.id][1]||c!==b)throw new Error('Factorial arm semantics mismatch');}
 const byId=new Map();
 for(const r of records){const {recordDigest,...payload}=r;
  if(recordDigest!==digest(payload)||r.manifestHash!==metadata.manifestHash||r.sourceHash!==metadata.sourceHash
   ||!planned.some(j=>j.id===r.job.id&&digest(j)===digest(r.job))||byId.has(r.job.id))throw new Error('Invalid/duplicate factorial record');
  if(r.status==='completed'&&r.outcomeDigest!==digest(r.outcome))throw new Error('Invalid outcome digest');
  byId.set(r.job.id,r);}
 const metrics=['bondTicks','starvationDeaths','lineagesOutlivingFounders','longestLineageTicks','pantryBondFuel','operatingExpense'];
 const groups=[];
 for(const block of metadata.requestedBlocks)for(const ticks of metadata.manifest.horizons){
  const rows=[],missing=[];
  for(const seed of metadata.manifest.seedBlocks[block]){
   const data=Object.fromEntries(arms.map(arm=>[arm,byId.get(planned.find(j=>j.block===block&&j.ticks===ticks&&j.seed===seed&&j.treatment===arm).id)]));
   if(arms.some(arm=>data[arm]?.status!=='completed')){missing.push({seed,arms:arms.filter(arm=>data[arm]?.status!=='completed')});continue;}
   const values=Object.fromEntries(metrics.map(key=>[key,Object.fromEntries(arms.map(arm=>[arm,data[arm].outcome[key]]))]));
   // Per-run ratio; charge simulation operating expense, not CPU watts.
   values.bondTicksPerOperatingUnit=Object.fromEntries(arms.map(arm=>[arm,data[arm].outcome.operatingExpense>0?
    data[arm].outcome.bondTicks/data[arm].outcome.operatingExpense:null]));
   for(const arm of arms){const cfg=data[arm].outcome.initialConfig?.bond;
    if(!cfg||cfg.organismHarvest.enabled!==expected[arm][0]||cfg.loopCirculation.enabled!==expected[arm][1]
     ||cfg.loopCirculation.closureEnabled!==expected[arm][1])throw new Error('Actual factorial configuration mismatch');}
   rows.push({seed,values,threadCpuMs:Object.fromEntries(arms.map(arm=>[arm,data[arm].cost?.threadCpuMs??null]))});
  }
  const contrasts={contactWithCirculation:v=>v.reference-v['no-contact'],contactWithoutCirculation:v=>v['no-circulation']-v.neither,
   circulationWithContact:v=>v.reference-v['no-circulation'],circulationWithoutContact:v=>v['no-contact']-v.neither,
   interaction:v=>v.reference-v['no-contact']-v['no-circulation']+v.neither};
  groups.push({block,ticks,rows,missing,contrasts:Object.fromEntries(Object.entries(contrasts).map(([name,fn])=>[name,
   Object.fromEntries([...metrics,'bondTicksPerOperatingUnit'].map(key=>[key,pairedEstimate(rows.map(row=>row.values[key])
    .filter(v=>Object.values(v).every(Number.isFinite)).map(fn))]))]))});
 }
 return {sourceHash:metadata.sourceHash,groups,warning:'Descriptive matched-seed screen, not a pruning decision. Positive interaction means complementarity on that metric, not necessarily benefit. No electrical-energy/intelligence claim. Validate a lean candidate on untouched environments before changing defaults.'};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 if(process.argv.length!==3)throw new Error('Usage: node scripts/analyze-factorial.mjs <batch-directory>');
 const root=resolve(process.argv[2]),metadata=JSON.parse(await readFile(join(root,'batch.json'),'utf8'));
 const records=await Promise.all((await readdir(join(root,'runs'))).filter(n=>n.endsWith('.json')).map(async n=>JSON.parse(await readFile(join(root,'runs',n),'utf8'))));
 console.log(JSON.stringify(factorialReport(metadata,records),null,2));
}
