import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {factorialReport} from '../scripts/analyze-factorial.mjs';
import {validateManifest,jobsFor,digest} from '../server/experiments/batch-manifest.mjs';
const manifest=validateManifest(JSON.parse(await readFile(new URL('../config/batches/ablation-screen.json',import.meta.url),'utf8')));
const metadata={manifest,manifestHash:digest(manifest),sourceHash:'fixture',requestedBlocks:['screening']};
const jobs=jobsFor(manifest,metadata.requestedBlocks);
const armValues={reference:10,'no-contact':6,'no-circulation':5,neither:3};
const records=jobs.map(job=>{
 const onContact=!['no-contact','neither'].includes(job.treatment),onCirculation=!['no-circulation','neither'].includes(job.treatment);
 const outcome={bondTicks:armValues[job.treatment],starvationDeaths:0,lineagesOutlivingFounders:1,longestLineageTicks:10,
  pantryBondFuel:2,operatingExpense:2,initialConfig:{bond:{organismHarvest:{enabled:onContact},loopCirculation:{enabled:onCirculation,closureEnabled:onCirculation}}}};
 const r={job,manifestHash:metadata.manifestHash,sourceHash:'fixture',status:'completed',outcome,outcomeDigest:digest(outcome),cost:{threadCpuMs:5}};
 return {...r,recordDigest:digest(r)};
});
const report=factorialReport(metadata,records),g=report.groups[0];
assert.equal(g.rows.length,3);assert.equal(g.contrasts.interaction.bondTicks.meanDifference,2);
assert.equal(g.contrasts.contactWithCirculation.bondTicks.meanDifference,4);
assert.equal(g.contrasts.contactWithoutCirculation.bondTicks.meanDifference,2);
assert.equal(g.contrasts.interaction.bondTicksPerOperatingUnit.meanDifference,1);
assert.equal(g.rows[0].threadCpuMs.reference,5);
assert.equal(factorialReport(metadata,records.slice(1)).groups[0].rows.length,2);
assert.equal(factorialReport(metadata,records.slice(1)).groups[0].missing.length,1);
assert.throws(()=>factorialReport(metadata,[...records,records[0]]),/duplicate/);
const tampered=structuredClone(records);tampered[0].outcome.bondTicks=1;
assert.throws(()=>factorialReport(metadata,tampered),/Invalid/);
const bad=structuredClone(metadata);bad.manifest.control='neither';assert.throws(()=>factorialReport(bad,records),/manifest digest/);
console.log('Factorial analysis: paired conditional effects/interaction, per-run ratios, incomplete quartets, hashes and duplicate rejection passed.');
