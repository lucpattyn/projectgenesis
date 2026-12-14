import {createHash} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {Simulation} from '../simulation/simulation.js';
import {ReincarnationController} from '../simulation/reincarnation.js';
import {accountingSnapshot} from '../simulation/energy-accounting.js';
export function evaluationWorld(job,genes,seed) {
 const sim=new Simulation();sim.stop();sim.headlessObservationMode=true;
 sim.config=structuredClone(job.config);
 const controller=new ReincarnationController({seed,adaptiveMorphologyEnabled:true});
 controller.applyRecipe(sim,{...job.candidate,labGenes:{...genes}});sim.stop();
 const opening=createHash('sha256').update(JSON.stringify({world:sim.world.tiles,
  members:sim.organisms.map(m=>({x:m.x,y:m.y,energy:m.energy,age:m.age,genome:m.genome})),rng:sim.random.getState()})).digest('hex');
 return {sim,opening};
}
async function measure(job,genes,seed,pause) {
 const {sim,opening}=evaluationWorld(job,genes,seed);let bondTicks=0,memberTicks=0;
 try {
  for(let tick=0;tick<job.ticks;tick++) {
   memberTicks+=sim.organisms.length;sim.step();bondTicks+=sim.bonds.size;
   if(tick%10===9) {
    const a=accountingSnapshot(sim);
    if(Math.abs(a.reconciliationError)>1e-6||a.outstanding>1e-8)throw Error('Evaluation accounting mismatch');
    if(pause)await delay(pause);
   }
  }
  return {opening,bondTicks,memberTicks,starvation:sim.energyEconomics.deaths['energy exhaustion']??0,
   expense:Object.values(sim.energyEconomics.expenses).reduce((a,b)=>a+b,0),work:sim.collectiveWorkCompletions??0,
   population:sim.organisms.length,bonds:sim.bonds.size};
 }finally{sim.stop();}
}
export async function evaluatePair(job,seed,pause=100) {
 // Alternate order without drawing from either simulation's random stream.
 let parent,candidate;
 if(seed%2){parent=await measure(job,job.parent.labGenes,seed,pause);candidate=await measure(job,job.candidate.labGenes,seed,pause);}
 else {candidate=await measure(job,job.candidate.labGenes,seed,pause);parent=await measure(job,job.parent.labGenes,seed,pause);}
 if(parent.opening!==candidate.opening)throw Error('Parent/candidate initial worlds differ');
 return {seed,parent,candidate};
}
