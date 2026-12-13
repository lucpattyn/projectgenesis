import assert from 'node:assert/strict';
import {Simulation} from '../server/simulation/simulation.js';
import {harvestPassingOrganisms} from '../server/simulation/organism-harvest.js';
import {prepareFoodPantries,settlePantryMaintenance,pantrySnapshot} from '../server/simulation/food-pantries.js';
const fixture=()=>{
 const s=new Simulation();s.stop();s.headlessObservationMode=true;
 Object.assign(s.config.bond.adaptiveMorphology,{enabled:true,alignedBudgetsEnabled:true});
 Object.assign(s.config.bond.foodPantries,{enabled:true,adaptiveReuseEnabled:true,reliableReservesEnabled:true});
 Object.assign(s.config.bond.organismHarvest,{enabled:true,reserveCaptureEnabled:true});
 s.organisms=s.organisms.slice(0,4);s.bonds.clear();
 for(const [i,m] of s.organisms.entries())Object.assign(m,{x:[10,11,10,9][i],y:[10,10,11,10][i],energy:150,
  lastOperatingExpense:1,foodPantry:{GREEN:0,BLUE:0,RED:0}});
 const [a,b,c,donor]=s.organisms;
 for(const [x,y] of [[a,b],[b,c],[c,a]])s.bonds.set(s.bondKey(x.id,y.id),{firstId:x.id,secondId:y.id,reserve:3,strength:1});
 donor.energy=Math.max(s.config.bond.supportThreshold,s.getReproductionEnergyFloor(donor))+10;
 return {s,a,b,c,donor};
};
const owned=s=>s.organisms.reduce((v,m)=>v+m.energy+Object.values(m.foodPantry).reduce((a,b)=>a+b,0),0)
 +[...s.bonds.values()].reduce((v,e)=>v+e.reserve,0);
let {s,a,b,c,donor}=fixture();const before=owned(s),preyEnergy=donor.energy,keys=[...s.bonds.keys()];
harvestPassingOrganisms(s);
assert.equal(donor.energy,preyEnergy-4);assert.equal(a.foodPantry.BLUE,3.2);
assert.equal(a.energy,149.9);assert.deepEqual([...s.bonds.keys()],keys);
assert.equal(s.organismHarvestStats.storedDelivered,3.2);assert.equal(s.organismHarvestStats.reserveContacts,1);
assert.equal(pantrySnapshot(s).stockedChambers,1,'existing + marker is backed by actual stored energy');
assert.ok(Math.abs(before-owned(s)-s.organismHarvestStats.conversionLoss-s.organismHarvestStats.captureCost)<1e-9);
assert.ok(Math.abs(s.organismHarvestStats.withdrawn-s.organismHarvestStats.delivered-s.organismHarvestStats.conversionLoss)<1e-9);
harvestPassingOrganisms(s);assert.equal(donor.energy,preyEnergy-4,'same-tick guard shares existing component capture cap');
// Saved reserve really feeds a declining body, not just a decorative counter.
a.energy=.5;const fed=s.pantryStats?.memberDelivered??0;prepareFoodPantries(s);
assert.ok(a.energy>.5);assert.ok(s.pantryStats.memberDelivered>fed);
// The same stored fuel can pay outstanding bond bills when body surplus cannot.
({s,a,b,c,donor}=fixture());harvestPassingOrganisms(s);
for(const m of [a,b,c])m.energy=s.getBondFundingFloor(m);
for(const e of s.bonds.values())e.reserve=0;
const saved=a.foodPantry.BLUE;settlePantryMaintenance(s);
assert.ok(a.foodPantry.BLUE<saved);assert.ok([...s.bonds.values()].some(e=>e.reserve>0));
assert.ok(s.pantryStats.lateBondDelivered>0);
// Refuges, room, locality and topology are hard limits, not just UI labels.
({s,a,b,c,donor}=fixture());donor.energy=s.getReproductionEnergyFloor(donor);
const refuge=donor.energy;harvestPassingOrganisms(s);assert.equal(donor.energy,refuge);
({s,a,b,c,donor}=fixture());for(const m of [a,b,c])m.foodPantry.BLUE=s.config.organism.foodEnergy*s.config.bond.foodPantries.capacityMealsPerMember-.2;
const full=a.foodPantry.BLUE;harvestPassingOrganisms(s);assert.ok(a.foodPantry.BLUE<=full+.2+1e-9);
assert.ok(Math.abs(s.organismHarvestStats.storedDelivered-.2)<1e-9);
for(const change of ['off','no-loop','disabled-pantry','remote','bonded-donor','dormant','collector-budget']){
 ({s,a,b,c,donor}=fixture());
 if(change==='off')s.config.bond.organismHarvest.reserveCaptureEnabled=false;
 if(change==='no-loop')s.bonds.delete(s.bondKey(b.id,c.id));
 if(change==='disabled-pantry')s.config.bond.foodPantries.enabled=false;
 if(change==='remote')donor.x=40;
 if(change==='bonded-donor')s.bonds.set(s.bondKey(donor.id,b.id),{firstId:donor.id,secondId:b.id,reserve:3,strength:1});
 if(change==='dormant')for(const edge of s.bonds.values())edge.dormant=true;
 if(change==='collector-budget')for(const m of [a,b,c])m.energy=s.getBondFundingFloor(m);
 const energy=donor.energy;harvestPassingOrganisms(s);assert.equal(donor.energy,energy,change);
}
({s,a,b,c,donor}=fixture());a.energy=30;for(const edge of s.bonds.values())edge.reserve=0;
harvestPassingOrganisms(s);assert.equal(s.organismHarvestStats.storedDelivered,0,'immediate rescue precedes banking');
assert.ok(s.organismHarvestStats.bodyDelivered+s.organismHarvestStats.bondFunding>0);
console.log('Contact reserves: paid finite capture, donor/collector protection, capacity/locality/topology, no recruitment, actual later body/upkeep use and off controls passed.');
process.exit(0);
