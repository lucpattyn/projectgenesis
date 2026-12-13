import assert from 'node:assert/strict';
import {Simulation} from '../server/simulation/simulation.js';
import {capturePassingOverflow,captureDeathLeftovers,wasteBasketSnapshot} from '../server/simulation/waste-baskets.js';
import {prepareFoodPantries,settlePantryMaintenance,loseDeadPantry} from '../server/simulation/food-pantries.js';
import {ReincarnationController} from '../server/simulation/reincarnation.js';
import {captureCheckpoint,decodeCheckpoint,restoreCheckpoint,checkpointFingerprint} from '../server/checkpoints.js';
const fixture=()=>{
 const s=new Simulation();s.stop();s.headlessObservationMode=true;
 Object.assign(s.config.bond.adaptiveMorphology,{enabled:true,alignedBudgetsEnabled:true});
 Object.assign(s.config.bond.foodPantries,{enabled:true,adaptiveReuseEnabled:true,reliableReservesEnabled:true});
 s.config.bond.organismHarvest.wasteCaptureEnabled=true;s.organisms=s.organisms.slice(0,4);s.bonds.clear();
 for(const [i,m] of s.organisms.entries())Object.assign(m,{x:[10,11,10,9][i],y:[10,10,11,10][i],energy:150,
  lastOperatingExpense:1,foodPantry:{GREEN:0,BLUE:0,RED:0}});
 const [a,b,c,source]=s.organisms;
 for(const [x,y] of [[a,b],[b,c],[c,a]])s.bonds.set(s.bondKey(x.id,y.id),{firstId:x.id,secondId:y.id,reserve:3,strength:1});
 return {s,a,b,c,source};
};
let {s,a,b,c,source}=fixture();
const meal=()=>({consumedResource:'GREEN',overflowEnergy:10,energyFlow:{losses:{capacityOverflow:10}}});
source.energyLedger.losses.capacityOverflow=10;const result=meal(),energy=source.energy;
capturePassingOverflow(s,source,result);
assert.equal(source.energy,energy,'never drain the living body');assert.equal(result.overflowEnergy,6);
assert.equal(result.energyFlow.losses.capacityOverflow,6);assert.equal(source.energyLedger.losses.capacityOverflow,6);
assert.equal(a.foodPantry.GREEN,3.2);assert.equal(s.wasteBasketStats.overflowCaptured,3.2);
capturePassingOverflow(s,source,result);assert.equal(result.overflowEnergy,6,'one component budget across multiple sources/calls');
const code=await checkpointFingerprint(),controller=new ReincarnationController(),restored=fixture().s;
restoreCheckpoint(restored,new ReincarnationController(),decodeCheckpoint(captureCheckpoint(s,controller,code),code));
assert.deepEqual(restored.wasteBasketBudget,s.wasteBasketBudget);assert.deepEqual(restored.wasteBasketStats,s.wasteBasketStats);
assert.deepEqual(restored.organisms.map(m=>m.foodPantry),s.organisms.map(m=>m.foodPantry));
source.alive=false;source.foodPantry.BLUE=5;captureDeathLeftovers(s,source);assert.equal(source.foodPantry.BLUE,5);
s.simulationTicks++;const deadBody=source.energy;captureDeathLeftovers(s,source);
assert.equal(source.foodPantry.BLUE,1);assert.equal(source.energy,deadBody,'pantry salvage uses the shared budget before body recycling');
assert.equal(s.wasteBasketStats.deathFoodCaptured,3.2);loseDeadPantry(s,source);assert.equal(s.pantryStats.deathLost,1);
s.simulationTicks++;captureDeathLeftovers(s,source);assert.equal(source.energy,deadBody-4);
assert.equal(s.wasteBasketStats.deathBodyCaptured,3.2);
assert.ok(Math.abs(s.wasteBasketStats.withdrawn-s.wasteBasketStats.captured-s.wasteBasketStats.conversionLoss)<1e-9);
const stored=[a,b,c].reduce((v,m)=>v+Object.values(m.foodPantry).reduce((a,b)=>a+b,0),0);
assert.ok(Math.abs(stored-s.wasteBasketStats.captured)<1e-9);
// Recovered inventory supplies living needs and actual bond bills.
a.energy=.5;prepareFoodPantries(s);assert.ok(a.energy>.5);
for(const m of [a,b,c])m.energy=s.getBondFundingFloor(m);
for(const edge of s.bonds.values())edge.reserve=0;
settlePantryMaintenance(s);assert.ok(s.pantryStats.lateBondDelivered>0);
for(const mode of ['off','remote','no-loop','full','budget']){
 ({s,a,b,c,source}=fixture());
 if(mode==='off')s.config.bond.organismHarvest.wasteCaptureEnabled=false;
 if(mode==='remote')source.x=40;
 if(mode==='no-loop')s.bonds.delete(s.bondKey(b.id,c.id));
 if(mode==='full')for(const m of [a,b,c])m.foodPantry.BLUE=s.config.organism.foodEnergy*s.config.bond.foodPantries.capacityMealsPerMember;
 if(mode==='budget')for(const m of [a,b,c])m.energy=s.getBondFundingFloor(m);
 const event=meal();source.energyLedger.losses.capacityOverflow=10;capturePassingOverflow(s,source,event);
 assert.equal(event.overflowEnergy,10,mode);assert.equal(s.wasteBasketStats??null, null,mode);
}
({s,a,b,c,source}=fixture());const aliveEnergy=source.energy;captureDeathLeftovers(s,source);assert.equal(source.energy,aliveEnergy);
assert.equal(s.wasteBasketStats??null,null);wasteBasketSnapshot(s);assert.equal(s.wasteBasketStats??null,null,'snapshot is read-only');
// Exercise the real removal hook: recycled body cannot also become residue/death loss.
({s,a,b,c,source}=fixture());source.energy=10;source.alive=false;source.deathReason='age';
const own=()=>s.organisms.reduce((v,m)=>v+m.energy+Object.values(m.foodPantry).reduce((a,b)=>a+b,0),0)
 +[...s.bonds.values()].reduce((v,e)=>v+e.reserve,0);
const opening=own(),residue=s.deathResidueCreated;s.removeDeadOrganisms();
assert.equal(s.organisms.length,3);assert.equal(s.wasteBasketStats.deathBodyCaptured,3.2);
assert.ok(Math.abs(opening-own()-(s.deathResidueCreated-residue)-s.energyEconomics.losses.deathStoredEnergy
 -s.wasteBasketStats.conversionLoss-s.wasteBasketStats.captureCost)<1e-9);
console.log('Waste baskets: finite overflow/death capture, no living body drain, no duplicate plume/loss, shared cap, storage accounting, actual later feeding/upkeep, locality/capacity/off and read-only snapshots passed.');
process.exit(0);
