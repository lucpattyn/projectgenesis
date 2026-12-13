import assert from 'node:assert/strict';
import {Simulation} from '../server/simulation/simulation.js';
import {ReincarnationController} from '../server/simulation/reincarnation.js';
import {MORPHOLOGY_PROFILES} from '../server/simulation/adaptive-morphology.js';
import {experienceMemorySnapshot} from '../server/simulation/experience-memory.js';
function run(speed,headless){
 const s=new Simulation();s.stop();s.headlessObservationMode=headless;
 Object.assign(s.config.bond.adaptiveMorphology,MORPHOLOGY_PROFILES['adaptive-foraging']);
 Object.assign(s.config.bond.foodPantries,{enabled:true,adaptiveReuseEnabled:true,reliableReservesEnabled:true});
 Object.assign(s.config.bond.loopCirculation,{enabled:true,closureEnabled:true});
 s.config.bond.reserveAccess.nurseryEnabled=true;
 Object.assign(s.config.bond.experienceMemory,{mode:'learn',ordinarySupportEnabled:true,inheritance:'parent',sharing:true});
 const c=new ReincarnationController({seed:713317,cycleTicks:260,adaptiveMorphologyEnabled:true});
 c.applyRecipe(s,c.chooseRecipe());s.stop();s.setSpeed(speed);
 for(let i=0;i<350;i++){s.step();if(i<349)c.observe(s);}
 const result={
  members:s.organisms.map(m=>({id:m.id,x:m.x,y:m.y,age:m.age,energy:m.energy,genome:m.genome,
   food:m.foodPantry,memory:m.experienceMemory,brain:m.brainExecution,trace:m.nodeTrace,
   policy:m.resourcePolicy,birth:m.experienceBirthTick})),
  bonds:[...s.bonds],tiles:s.world.serializeTiles(),resources:s.world.serializeResources(),food:s.world.serializeFoodAmounts(),
  money:Object.fromEntries(['income','expenses','losses','allocations','deaths'].map(k=>[k,s.energyEconomics[k]])),
  memory:experienceMemorySnapshot(s),random:s.random.getState(),choice:s.experienceChoiceRandom?.getState(),
  inheritance:s.experienceInheritanceRandom?.getState(),nursery:s.reserveNurseryRandom?.getState(),controller:c.snapshot(s)
 };s.stop();return result;
}
const normal=run(1,false),fast=run(50,true);
assert.deepEqual(fast,normal,'active memory/inheritance/sharing must not depend on rendering or display speed');
assert.ok(normal.controller.cycle>=1);assert.ok((normal.memory.feedback??0)>0);
console.log(`Active experience, paid sharing/inheritance, food/body/seed ledgers, brains, private RNGs and cycle carry are identical at speed 1/visual and speed 50/headless (${normal.memory.feedback} latest-world lessons).`);
process.exit(0);
