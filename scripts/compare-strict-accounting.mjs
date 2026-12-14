import {writeFile,mkdir} from 'node:fs/promises';
import {runJob} from '../server/experiments/batch-job.mjs';
import {checkpointFingerprint} from '../server/checkpoints.js';
const results=[];
const fingerprint=await checkpointFingerprint();
for(const seed of [713301,713302,713303])for(const mode of ['legacy','strict']) {
 const result=runJob({seed,ticks:1200,cycleTicks:1000,sampleEvery:100,profile:'adaptive-foraging',
   overrides:{'energeticEconomics.accountingMode':mode}});
 const o=result.outcome;
 const row={seed,mode,finalPopulation:o.finalPopulation,finalBonds:o.finalBonds,bondTicks:o.bondTicks,
   starvationDeaths:o.starvationDeaths,hungerPer1000:o.hungerPer1000,
   finalEnergyAccounting:o.finalEnergyAccounting,cycles:o.cycles.map(c=>c.energyAccounting)};
 results.push({summary:row,...result});console.log(JSON.stringify(row));
 await mkdir('data/strict-accounting',{recursive:true});
 await writeFile('data/strict-accounting/comparison.json',JSON.stringify({fingerprint,results},null,2));
}
process.exit(0);
