import assert from 'node:assert/strict';
import {selectMemoryCandidate} from '../server/experiments/experience-selection.mjs';
const seeds=[1,2,3],arms=['off','observe','learn','permuted','random','inherited','scrambled','shared','inherited-shared'];
function fixture(){return seeds.flatMap(seed=>arms.map(treatment=>({status:'completed',job:{seed,treatment},
 outcome:{longestLineageTicks:100,bondTicks:1000,starvationDeaths:10,organismTicks:10000}})));}
const set=(records,id,key,values)=>records.filter(r=>r.job.treatment===id).forEach((r,i)=>r.outcome[key]=values[i]);
let records=fixture();set(records,'learn','longestLineageTicks',[110,110,110]);set(records,'inherited','longestLineageTicks',[140,140,140]);
assert.equal(selectMemoryCandidate(records,seeds,arms).selected,'learn','prefer simple passing model, not largest result');
set(records,'learn','longestLineageTicks',[70,130,130]);assert.equal(selectMemoryCandidate(records,seeds,arms).selected,'inherited','reject catastrophic paired loss');
set(records,'inherited','bondTicks',[940,940,940]);assert.equal(selectMemoryCandidate(records,seeds,arms).diagnosticOnly,true);
records=fixture();set(records,'learn','longestLineageTicks',[110,110,110]);set(records,'learn','starvationDeaths',[11,11,11]);
assert.equal(selectMemoryCandidate(records,seeds,arms).diagnosticOnly,true,'hunger guard');
set(records,'learn','starvationDeaths',[10,10,10]);set(records,'random','longestLineageTicks',[150,150,150]);
assert.equal(selectMemoryCandidate(records,seeds,arms).comparisons.random.selectedHigher,false,'do not conceal stronger random control');
assert.throws(()=>selectMemoryCandidate(records.slice(1),seeds,arms),/all planned pairs/);
assert.throws(()=>selectMemoryCandidate([...records,records[0]],seeds,arms),/Duplicate/);
console.log('Preregistered priority, paired/worst-case, hunger/bond guards, random-control caveat and missing/duplicate rejection passed.');
