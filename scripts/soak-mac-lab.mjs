import assert from 'node:assert/strict';
import {Simulation} from '../server/simulation/simulation.js';
import {ReincarnationController} from '../server/simulation/reincarnation.js';
import {MORPHOLOGY_PROFILES} from '../server/simulation/adaptive-morphology.js';
import {accountingSnapshot} from '../server/simulation/energy-accounting.js';
import {mkdir,writeFile} from 'node:fs/promises';
const sim=new Simulation();sim.stop();sim.headlessObservationMode=true;
Object.assign(sim.config.bond.adaptiveMorphology,MORPHOLOGY_PROFILES['adaptive-foraging']);
Object.assign(sim.config.bond.foodPantries,{enabled:true,reliableReservesEnabled:true,adaptiveReuseEnabled:true});
sim.config.bond.resourcePolicy.mode='evolved';sim.config.energeticEconomics.accountingMode='strict';
sim.config.bond.loopCirculation.enabled=true;sim.config.bond.loopCirculation.closureEnabled=true;
sim.config.bond.organismHarvest.enabled=true;
const c=new ReincarnationController({seed:160104,adaptiveMorphologyEnabled:true});c.autonomousLab=true;
c.applyRecipe(sim,c.chooseRecipe());sim.stop();
const rows=[];
for(let i=1;i<=1200;i++) {
 sim.step();
 const a=accountingSnapshot(sim);assert.ok(Math.abs(a.reconciliationError)<1e-6);assert.ok(a.outstanding<1e-8);
 if(i%200===0){const row={elapsed:i,cycle:c.cycle,population:sim.organisms.length,bonds:sim.bonds.size,accounting:a,recipe:c.recipe};rows.push(row);console.log(JSON.stringify(row));}
 c.observe(sim);sim.stop();
}
assert.equal(c.cycle,1);assert.ok(c.lastResult&&c.recipe.mutation);
await mkdir('data/mac-lab-test',{recursive:true});await writeFile('data/mac-lab-test/soak.json',JSON.stringify({rows,history:c.history,carry:c.lastCarry},null,2));
process.exit(0);
