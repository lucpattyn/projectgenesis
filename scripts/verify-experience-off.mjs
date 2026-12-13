import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {runJob} from '../server/experiments/batch-job.mjs';
const root=process.argv[2];if(!root)throw new Error('Pass clean baseline checkout path');
const {runJob:legacy}=await import(pathToFileURL(resolve(root,'server/experiments/batch-job.mjs')));
// Omit only added configuration labels, not physical inventories or counters.
const physical=value=>JSON.parse(JSON.stringify(value,(key,v)=>['experienceMemory','deliveryPolicy','deliveryAuditEnabled','positiveOnly'].includes(key)?undefined:v));
for(const nursery of [false,true]){
 const job={seed:160104,ticks:400,cycleTicks:260,sampleEvery:100,profile:'adaptive-foraging',overrides:{'bond.reserveAccess.nurseryEnabled':nursery}};
 let first,second;
 const a=legacy(job,{onFinal:(s,c)=>{first={snapshot:physical(s.getSnapshot()),random:s.random.getState(),controller:c.snapshot(s)};}});
 const b=runJob(job,{onFinal:(s,c)=>{second={snapshot:physical(s.getSnapshot()),random:s.random.getState(),controller:c.snapshot(s)};}});
 assert.deepEqual(second,first,'off must preserve full visible state, ecology RNG and carry');
 for(const key of ['bondTicks','starvationDeaths','births','longestLineageTicks','nurseryBirths','nurseryAfterAgeDeath50'])assert.equal(a.outcome[key],b.outcome[key],key);
 console.log(JSON.stringify({baseline:'16e8952',nursery,ticks:400,offParity:true,bondTicks:b.outcome.bondTicks}));
}
process.exit(0);
