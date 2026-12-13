import assert from 'node:assert/strict';
import {Simulation} from '../server/simulation/simulation.js';
import {prepareLoopCirculation} from '../server/simulation/loop-circulation.js';
import {feedFastPantries,handleReserveNursery,reserveAccessSnapshot} from '../server/simulation/reserve-access.js';
import {closedLoops} from '../server/simulation/food-pantries.js';
import {ReincarnationController} from '../server/simulation/reincarnation.js';
import {captureCheckpoint,decodeCheckpoint,restoreCheckpoint,checkpointFingerprint} from '../server/checkpoints.js';
const fixture=()=>{
 const s=new Simulation();s.stop();s.headlessObservationMode=true;
 Object.assign(s.config.bond.adaptiveMorphology,{enabled:true,alignedBudgetsEnabled:true,renewalEnabled:true});
 Object.assign(s.config.bond.foodPantries,{enabled:true,adaptiveReuseEnabled:true,reliableReservesEnabled:true});
 s.config.bond.loopCirculation.enabled=true;
 Object.assign(s.config.bond.reserveAccess,{fastFeedingEnabled:true,nurseryEnabled:true});
 s.organisms=s.organisms.slice(0,5);s.bonds.clear();
 const [a,b,c,d,remote]=s.organisms;
 for(const [m,x,y] of [[a,10,10],[b,12,10],[c,12,12],[d,10,12],[remote,40,40]])Object.assign(m,{x,y,energy:70,
  lastOperatingExpense:2,age:20,foodPantry:{GREEN:0,BLUE:0,RED:0},brainExecution:{effectors:{bind:0,reproduce:0}}});
 for(const [x,y] of [[a,b],[b,c],[c,d],[d,a]])s.bonds.set(s.bondKey(x.id,y.id),{firstId:x.id,secondId:y.id,reserve:3,strength:1});
 prepareLoopCirculation(s);assert.equal(s.loopCirculationPlan.length,1);
 return {s,a,b,c,d,remote};
};
const owned=s=>s.organisms.reduce((v,m)=>v+m.energy+Object.values(m.foodPantry??{}).reduce((a,b)=>a+b,0),0)
 +[...s.bonds.values()].reduce((v,e)=>v+e.reserve,0);
let {s,a,b,c,d,remote}=fixture();a.energy=.1;c.foodPantry.BLUE=10;remote.foodPantry.BLUE=20;
let before=owned(s);feedFastPantries(s);
assert.ok(a.energy>3.99,'opposite member can receive its operating needs in one paid-compartment tick');
assert.equal(remote.foodPantry.BLUE,20);assert.ok(c.foodPantry.BLUE<10);
assert.ok(Math.abs(before-owned(s)-(s.energyEconomics.losses.pantryTransfer??0))<1e-8);
const after=owned(s);feedFastPantries(s);assert.equal(owned(s),after,'no repeated overfeeding');
({s,a,b,c,d,remote}=fixture());a.age=Math.ceil(s.config.organism.maxAge*.6);a.energy=90;
for(const m of [a,b,c,d])m.foodPantry.BLUE=40;
s.getReproductionOpportunity=()=>({opportunity:1});const age=a.age,oldId=a.id;
before=owned(s);handleReserveNursery(s);
assert.equal(s.reserveAccessStats.births,1);assert.equal(s.organisms.length,6);assert.equal(a.age,age);assert.equal(a.id,oldId);
const child=s.organisms.at(-1);assert.equal(child.age,0);assert.equal(child.parentId,a.id);assert.notEqual(child.id,a.id);
assert.equal(child.generation,a.generation+1);assert.ok(a.energy>=s.getBondFundingFloor(a));
assert.ok(child.energy>=s.getBondFundingFloor(a));assert.ok(s.areAdjacent(a,child));
assert.ok(s.reserveAccessStats.nurseryFood>0);
assert.ok(Math.abs(before-owned(s)-(s.energyEconomics.losses.pantryTransfer??0))<1e-8,'parent/child/real seed reserves conserve energy');
assert.equal([...s.bonds.values()].filter(e=>e.firstId===child.id||e.secondId===child.id).length,2);
const births=s.births;handleReserveNursery(s);assert.equal(s.births,births,'one funded replacement per old parent');
assert.ok(s.organisms.every(m=>(m.foodPantry?.BLUE??0)>=0));
for(const mode of ['off','unpaid','broken','poor','young','blocked','population','population-cap','connection-cap','component-cap']){
 ({s,a,b,c,d,remote}=fixture());a.age=Math.ceil(s.config.organism.maxAge*.6);a.energy=90;
 for(const m of [a,b,c,d])m.foodPantry.BLUE=40;
 s.getReproductionOpportunity=()=>({opportunity:mode==='population'?0:1});
 if(mode==='off')s.config.bond.reserveAccess.nurseryEnabled=false;
 if(mode==='unpaid')for(const edge of s.bonds.values())edge.reserve=0;
 if(mode==='broken')s.bonds.delete(s.bondKey(a.id,b.id));
 if(mode==='poor')for(const m of [a,b,c,d])m.foodPantry.BLUE=0;
 if(mode==='young')a.age=0;
 if(mode==='blocked')s.world.isWalkable=()=>false;
 if(mode.endsWith('-cap')){
  const support=s.config.guidedStructuralIntelligence.supportedDevelopment;support.enabled=true;
  if(mode==='population-cap')support.populationCap=5;
  if(mode==='connection-cap')support.connectionCap=s.bonds.size;
  if(mode==='component-cap')support.connectionCapPerComponent=s.bonds.size;
 }
 const energy=owned(s),random=s.random.getState();handleReserveNursery(s);
 assert.equal(s.organisms.length,5,mode);assert.equal(owned(s),energy,mode);
 if(mode==='off')assert.equal(s.random.getState(),random);
}
({s,a,b,c,d,remote}=fixture());s.config.bond.reserveAccess.fastFeedingEnabled=false;
const snapshot=s.reserveAccessStats;reserveAccessSnapshot(s);assert.equal(s.reserveAccessStats,snapshot,'snapshot is read-only');
// A peer-linked successor must retain a closed path after its real parent dies.
({s,a,b,c,d,remote}=fixture());s.config.bond.reserveAccess.peerConnectionsEnabled=true;
a.age=Math.ceil(s.config.organism.maxAge*.6);a.energy=90;
for(const m of [a,b,c,d])m.foodPantry.BLUE=40;
s.getReproductionOpportunity=()=>({opportunity:1});before=owned(s);handleReserveNursery(s);
const successor=s.organisms.at(-1);assert.equal(s.reserveAccessStats.births,1);
assert.equal(s.bonds.has(s.bondKey(a.id,successor.id)),false,'not dependent on the retiring parent');
assert.ok(Math.abs(before-owned(s)-(s.energyEconomics.losses.pantryTransfer??0))<1e-8);
a.alive=false;a.deathReason='maximum age';s.removeDeadOrganisms();
assert.ok(closedLoops(s).some(loop=>loop.memberIds.includes(successor.id)),'paid successor keeps a cycle with living peers');
assert.equal(successor.alive,true);assert.equal(a.alive,false,'no resurrection or age reset');
// Save a live paid-nursery trajectory, including actual parent/child aliases.
({s,a,b,c,d,remote}=fixture());s.config.bond.reserveAccess.peerConnectionsEnabled=true;
a.age=Math.ceil(s.config.organism.maxAge*.6);a.energy=90;
for(const m of [a,b,c,d])m.foodPantry.BLUE=40;
s.getReproductionOpportunity=()=>({opportunity:1});handleReserveNursery(s);delete s.getReproductionOpportunity;
const code=await checkpointFingerprint(),controller=new ReincarnationController(),restored=fixture().s,otherController=new ReincarnationController();
restoreCheckpoint(restored,otherController,decodeCheckpoint(captureCheckpoint(s,controller,code),code));
assert.equal(restored.reserveNurseryCohort[0].child,restored.organisms.find(m=>m.id===s.organisms.at(-1).id));
for(let i=0;i<50;i++){s.step();restored.step();}
assert.deepEqual(restored.getSnapshot(),s.getSnapshot(),'active nursery/feeding trajectory resumes exactly');
assert.equal(restored.random.getState(),s.random.getState());
assert.equal(restored.reserveNurseryRandom.getState(),s.reserveNurseryRandom.getState());
// A failed attempt cannot create a false improvement by rerolling the world.
const rejected=fixture().s,control=fixture().s;
for(const instance of [rejected,control]){
 instance.organisms[0].age=Math.ceil(instance.config.organism.maxAge*.6);instance.organisms[0].energy=90;
 for(const m of instance.organisms.slice(0,4))m.foodPantry.BLUE=40;
 instance.config.bond.reserveAccess.fastFeedingEnabled=false;
 instance.getReproductionOpportunity=()=>({opportunity:.5});
}
control.config.bond.reserveAccess.nurseryEnabled=false;rejected.reserveNurseryRandom=()=>1;
for(let i=0;i<50;i++){rejected.step();control.step();}
const physical=value=>JSON.parse(JSON.stringify(value,(key,v)=>key==='reserveAccess'?undefined:v));
assert.deepEqual(physical(rejected.getSnapshot()),physical(control.getSnapshot()),'failed attempts preserve physical trajectory');
assert.equal(rejected.random.getState(),control.random.getState());
console.log('Reserve access: funded-loop urgent meals, per-hop losses/ownership, no remote food, paid local birth/seeds, no rejuvenation/duplication, bounded replacement and off/unpaid/site/age/budget controls passed.');
process.exit(0);
