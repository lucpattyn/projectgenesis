import assert from 'node:assert/strict';
import {Simulation} from '../server/simulation/simulation.js';
import {ReincarnationController} from '../server/simulation/reincarnation.js';
import {MORPHOLOGY_PROFILES} from '../server/simulation/adaptive-morphology.js';
import {prepareResourcePolicies,inheritResourcePolicy,savingsFraction,validateResourcePolicy} from '../server/simulation/resource-policy.js';
import {captureCheckpoint,decodeCheckpoint,restoreCheckpoint,checkpointFingerprint} from '../server/checkpoints.js';
import {storeHarvest} from '../server/simulation/food-pantries.js';
function world(mode) {
 const sim=new Simulation();sim.stop();sim.headlessObservationMode=true;
 Object.assign(sim.config.bond.adaptiveMorphology,MORPHOLOGY_PROFILES['adaptive-foraging']);
 Object.assign(sim.config.bond.foodPantries,{enabled:true,adaptiveReuseEnabled:true,reliableReservesEnabled:true});
 Object.assign(sim.config.bond.loopCirculation,{enabled:true,closureEnabled:true});sim.config.bond.organismHarvest.enabled=true;
 sim.config.bond.resourcePolicy.mode=mode;
 const controller=new ReincarnationController({seed:410009,adaptiveMorphologyEnabled:true});controller.applyRecipe(sim,controller.chooseRecipe());sim.stop();
 return {sim,controller};
}
const evolved=world('evolved'),resampled=world('resampled'),inherited=world('inherit-only');
const before=evolved.sim.random.getState(),energy=evolved.sim.organisms.map(m=>m.energy);
for(const pair of [evolved,resampled,inherited])prepareResourcePolicies(pair.sim);
assert.deepEqual(evolved.sim.organisms.map(m=>m.resourcePolicy),resampled.sim.organisms.map(m=>m.resourcePolicy),'initial genetic variation must match');
assert.deepEqual(evolved.sim.organisms.map(m=>m.resourcePolicy),inherited.sim.organisms.map(m=>m.resourcePolicy));
assert.equal(evolved.sim.random.getState(),before);assert.deepEqual(evolved.sim.organisms.map(m=>m.energy),energy);
for(const pair of [evolved,resampled,inherited])pair.sim.organisms[0].resourcePolicy.saving=.2;
evolved.sim.config.bond.resourcePolicy.mutationRate=1;
for(let i=0;i<50;i++) {
 const children=[];
 for(const pair of [evolved,resampled,inherited]){const child={energy:20};inheritResourcePolicy(pair.sim,pair.sim.organisms[0],child);children.push(child);assert.equal(child.energy,20);}
 assert.equal(children[2].resourcePolicy.saving,.2);
 assert.ok(children[0].resourcePolicy.saving>=.17&&children[0].resourcePolicy.saving<=.23);
 assert.ok(children[1].resourcePolicy.saving>=0&&children[1].resourcePolicy.saving<=.3);
 assert.equal(children[0].resourcePolicy.parentSaving,.2);
 assert.equal(evolved.sim.resourcePolicyRandom.getState(),resampled.sim.resourcePolicyRandom.getState(),'active modes consume equal policy-RNG draws');
}
assert.ok(evolved.sim.resourcePolicyStats.mutations>0);
// The gene changes an actual paid allocation, not just displayed metadata.
const phenotype=world('evolved').sim;
phenotype.organisms=phenotype.organisms.slice(0,3);phenotype.bonds.clear();
for(const [i,m] of phenotype.organisms.entries())Object.assign(m,{x:10+i,y:10+(i===2?1:0),energy:150,
 foodPantry:{GREEN:0,BLUE:0,RED:0},resourcePolicy:{saving:i===0?.3:0,generation:0}});
for(let i=0;i<3;i++){const a=phenotype.organisms[i],b=phenotype.organisms[(i+1)%3];
 phenotype.bonds.set(phenotype.bondKey(a.id,b.id),{firstId:a.id,secondId:b.id,reserve:3,strength:1});}
for(const m of phenotype.organisms.slice(0,2))storeHarvest(phenotype,m,
 {consumedEnergy:10,consumedResource:'GREEN',overflowEnergy:0,energyFlow:{losses:{capacityOverflow:0}}});
assert.equal(phenotype.organisms[0].foodPantry.GREEN,3);assert.equal(phenotype.organisms[0].energy,147);
assert.equal(phenotype.organisms[1].foodPantry.GREEN,0);assert.equal(phenotype.organisms[1].energy,150);
const fingerprint=await checkpointFingerprint();
const captured=decodeCheckpoint(captureCheckpoint(evolved.sim,evolved.controller,fingerprint),fingerprint);
const restored=world('off');restoreCheckpoint(restored.sim,restored.controller,captured);
assert.equal(restored.sim.resourcePolicyRandom(),evolved.sim.resourcePolicyRandom(),'policy RNG resumes independently');
const trajectory=world('evolved');prepareResourcePolicies(trajectory.sim);
for(let i=0;i<80;i++)trajectory.sim.step();
const resumed=world('off');restoreCheckpoint(resumed.sim,resumed.controller,
 decodeCheckpoint(captureCheckpoint(trajectory.sim,trajectory.controller,fingerprint),fingerprint));
for(let i=0;i<100;i++){trajectory.sim.step();resumed.sim.step();}
assert.deepEqual(resumed.sim.getSnapshot(),trajectory.sim.getSnapshot(),'active policy trajectory must resume exactly');
assert.equal(resumed.sim.random.getState(),trajectory.sim.random.getState());
assert.equal(resumed.sim.resourcePolicyRandom.getState(),trajectory.sim.resourcePolicyRandom.getState());
const fixed=world('fixed'),off=world('off');
prepareResourcePolicies(fixed.sim);assert.ok(fixed.sim.organisms.every(m=>m.resourcePolicy.saving===.15));
prepareResourcePolicies(off.sim);assert.ok(off.sim.organisms.every(m=>m.resourcePolicy===undefined));
assert.equal(savingsFraction(off.sim,off.sim.organisms[0]),.15);
for(let i=0;i<280;i++){fixed.sim.step();off.sim.step();}
const clean=value=>JSON.parse(JSON.stringify(value,(key,v)=>key==='resourcePolicy'?undefined:v));
assert.deepEqual(clean(fixed.sim.getSnapshot()),clean(off.sim.getSnapshot()),'fixed control preserves old pantry physics');
assert.equal(fixed.sim.random.getState(),off.sim.random.getState());
const carried=evolved.sim.organisms.slice(0,4),genes=carried.map(m=>structuredClone(m.resourcePolicy));
for(const [i,m] of carried.entries()){m.x=10+i;m.y=10;m.energy=150;}
const carry={members:carried,bonds:carried.slice(1).map((m,i)=>({firstId:carried[i].id,secondId:m.id,reserve:3,strength:1})),reserves:[],facetCount:0};
evolved.controller.applyRecipe(evolved.sim,evolved.controller.recipes()[1],carry);evolved.sim.stop();
assert.deepEqual(carried.map(m=>m.resourcePolicy),genes,'carried genes are not resampled/rejuvenated');
assert.ok(evolved.sim.resourcePolicyStats.cycleDescendants>0,'incoming descendants inherit from eligible parents');
assert.ok(evolved.sim.organisms.some(m=>m.resourcePolicy?.origin==='cycle'));
evolved.sim.config.bond.resourcePolicy.maximum=Infinity;assert.throws(()=>validateResourcePolicy(evolved.sim),/bounds/);
console.log('Resource-policy bounds, matched founders, local inheritance/mutation, resampling controls, independent RNG, checkpoint/carry, cycle descendants, fixed/off physics and no energy creation passed.');
process.exit(0);
