// Read-only instrumentation of the actual starvation-decision hook. No rescue,
// extra harvest, random draw, or remote state is made available to an actor.
import {writeFile,mkdir} from 'node:fs/promises';
import {Simulation} from '../server/simulation/simulation.js';
import {ReincarnationController} from '../server/simulation/reincarnation.js';
import {MORPHOLOGY_PROFILES} from '../server/simulation/adaptive-morphology.js';
import {pantryNetwork} from '../server/simulation/food-pantries.js';
import {stock,storedTotal,operatingTarget} from '../server/simulation/pantry-inventory.js';
import {batchIdentity} from '../server/experiments/batch-runner.mjs';
const seed=Number(process.argv[2]??713301),ticks=Number(process.argv[3]??1200);
const identity=await batchIdentity(); // Capture BEFORE running, not after source edits elsewhere.
if(!Number.isSafeInteger(seed)||!Number.isSafeInteger(ticks)||ticks<1||ticks>5000)throw Error('Bounded seed/ticks required');
const sim=new Simulation();sim.stop();sim.headlessObservationMode=true;
Object.assign(sim.config.bond.adaptiveMorphology,MORPHOLOGY_PROFILES['adaptive-foraging']);
Object.assign(sim.config.bond.foodPantries,{enabled:true,adaptiveReuseEnabled:true,reliableReservesEnabled:true});
Object.assign(sim.config.bond.loopCirculation,{enabled:true,closureEnabled:true});sim.config.bond.organismHarvest.enabled=true;
const controller=new ReincarnationController({seed,cycleTicks:1000,adaptiveMorphologyEnabled:true});
controller.applyRecipe(sim,controller.chooseRecipe());sim.stop();
const events=[],original=sim.recordStarvationDiagnostic.bind(sim);
let elapsed=0;
sim.recordStarvationDiagnostic=function(member,...args){
 const network=pantryNetwork(sim),adjacent=network.neighbors.get(member.id)??[];
 const queue=[member],seen=new Set([member.id]);
 // The dying member may already be marked dead; include its still-live direct
 // bonded neighbours explicitly rather than incorrectly reporting isolation.
 for(const edge of sim.bonds.values())if(!edge.dormant&&(edge.firstId===member.id||edge.secondId===member.id)){
  const next=network.members.get(edge.firstId===member.id?edge.secondId:edge.firstId);
  if(next&&sim.areAdjacent(member,next)&&!seen.has(next.id)){seen.add(next.id);queue.push(next);adjacent.push(next);}
 }
 for(let i=1;i<queue.length;i++)for(const next of network.neighbors.get(queue[i].id)??[])
  if(!seen.has(next.id)){seen.add(next.id);queue.push(next);}
 const edible=m=>stock(m).GREEN+stock(m).BLUE;
 const surplus=m=>Math.max(0,edible(m)-Math.max(0,operatingTarget(sim,m)-m.energy));
 events.push({elapsed,cycle:controller.cycle,id:member.id,energy:member.energy,lastExpense:member.lastOperatingExpense,
  ownEdible:edible(member),ownRed:stock(member).RED,ownAllStored:storedTotal(member),
  adjacentEdible:adjacent.reduce((v,m)=>v+edible(m),0),adjacentSurplus:adjacent.reduce((v,m)=>v+surplus(m),0),
  componentEdible:queue.slice(1).reduce((v,m)=>v+edible(m),0),componentSurplus:queue.slice(1).reduce((v,m)=>v+surplus(m),0),
  members:queue.length});
 return original(member,...args);
};
for(elapsed=1;elapsed<=ticks;elapsed++){sim.step();if(elapsed<ticks)controller.observe(sim);}
const counts={deaths:events.length,withOwnEdible:events.filter(e=>e.ownEdible>1e-9).length,
 withAdjacentEdible:events.filter(e=>e.adjacentEdible>1e-9).length,
 withAdjacentSurplus:events.filter(e=>e.adjacentSurplus>1e-9).length,
 withComponentEdible:events.filter(e=>e.componentEdible>1e-9).length,
 withComponentSurplus:events.filter(e=>e.componentSurplus>1e-9).length};
const result={seed,ticks,identity,counts,events,
 note:'Read-only snapshots at real starvation decisions, not counterfactual preventability. Stored cargo and protected food are not immediately usable surplus; future transfers cannot rescue a dead member.'};
await mkdir('data/urgent-food-audit-final',{recursive:true});
await writeFile(`data/urgent-food-audit-final/${seed}-${ticks}.json`,JSON.stringify(result,null,2));
console.log(JSON.stringify({seed,ticks,...counts}));sim.stop();process.exit(0);
