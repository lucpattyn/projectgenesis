import assert from 'node:assert/strict';
import {Simulation} from '../server/simulation/simulation.js';
import {ReincarnationController} from '../server/simulation/reincarnation.js';
import {MORPHOLOGY_PROFILES} from '../server/simulation/adaptive-morphology.js';
import {accountingSnapshot} from '../server/simulation/energy-accounting.js';
import {mkdir,writeFile} from 'node:fs/promises';
const sim=new Simulation();sim.stop();sim.headlessObservationMode=true;
Object.assign(sim.config.bond.adaptiveMorphology,MORPHOLOGY_PROFILES['adaptive-foraging']);
Object.assign(sim.config.bond.foodPantries,{enabled:true,reliableReservesEnabled:true,adaptiveReuseEnabled:true});
Object.assign(sim.config.bond.loopCirculation,{enabled:true,closureEnabled:true});
sim.config.bond.organismHarvest.enabled=true;sim.config.bond.resourcePolicy.mode='evolved';
sim.config.energeticEconomics.accountingMode='strict';
const c=new ReincarnationController({seed:160104,adaptiveMorphologyEnabled:true});
c.autonomousLab=true;c.validatedLab=true;c.ecosystemLab=true;c.applyRecipe(sim,c.chooseRecipe());sim.stop();
const rows=[];
for(let i=1;i<=3200;i++) {
 sim.step();const a=accountingSnapshot(sim);assert.ok(Math.abs(a.reconciliationError)<1e-6);assert.ok(a.outstanding<1e-8);
 for(const group of ['income','expenses','allocations','losses'])assert.ok(Object.values(sim.energyEconomics[group]).every(Number.isFinite),`Non-finite ${group}`);
 if(i%200===0) {
  const row={elapsed:i,cycle:c.cycle,habitat:c.recipe.habitat,genes:c.recipe.labGenes,population:sim.organisms.length,bonds:sim.bonds.size,
   fieldSupport:sim.morphologyStats?.fieldMemberSupport??0,pantry:sim.pantryStats,learning:sim.organisms.filter(m=>Object.keys(m.morphologyPreferences??{}).length).length};
  rows.push(row);console.log(JSON.stringify(row));
 }
 c.observe(sim);sim.stop();
}
assert.equal(c.cycle,3);assert.equal(new Set(rows.map(r=>r.habitat)).size,3);
await mkdir('data/ecosystem-test',{recursive:true});await writeFile('data/ecosystem-test/soak.json',JSON.stringify({rows,carry:c.lastCarry,history:c.history},null,2));
process.exit(0);
