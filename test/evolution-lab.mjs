import assert from 'node:assert/strict';
import {Simulation} from '../server/simulation/simulation.js';
import {ReincarnationController} from '../server/simulation/reincarnation.js';
import {LAB_GENES} from '../server/simulation/evolution-lab.js';
import {captureCheckpoint,decodeCheckpoint,restoreCheckpoint} from '../server/checkpoints.js';
const c=new ReincarnationController({seed:81209,cycleTicks:5,adaptiveMorphologyEnabled:true});c.autonomousLab=true;
const sim=new Simulation();sim.stop();sim.headlessObservationMode=true;
sim.config.energeticEconomics.accountingMode='strict';sim.config.bond.resourcePolicy.mode='evolved';
Object.assign(sim.config.bond.foodPantries,{enabled:true,reliableReservesEnabled:true,adaptiveReuseEnabled:true});
c.applyRecipe(sim,c.chooseRecipe());sim.stop();const seen=new Set(),seeds=new Set();
for(let cycle=0;cycle<8;cycle++) {
 for(let i=0;i<5;i++)sim.step();
 seen.add(JSON.stringify(c.recipe.labGenes));seeds.add(sim.seed);
 for(const [key,[lo,hi]]of Object.entries(LAB_GENES))assert.ok(c.recipe.labGenes[key]>=lo&&c.recipe.labGenes[key]<=hi);
 assert.equal(c.recipe.foodGrowthRate,.36);assert.equal(c.recipe.foodAttempts,6);assert.equal(c.recipe.movementCostMultiplier,.9);
 assert.equal(sim.config.energeticEconomics.accountingMode,'strict');
 assert.ok(c.observe(sim));sim.stop();
}
assert.ok(seen.size>4&&seeds.size===8);assert.ok(c.labArchive.length<=3);
const saved=decodeCheckpoint(captureCheckpoint(sim,c,'test'),'test');
const copy=new Simulation();copy.stop();const cc=new ReincarnationController();restoreCheckpoint(copy,cc,saved);
assert.equal(cc.autonomousLab,true);assert.deepEqual(cc.chooseRecipe(),c.chooseRecipe(),'search RNG and selection survive restart');
assert.deepEqual(cc.labArchive,c.labArchive);
console.log('Eight live cycle boundaries: bounded distinct behaviour mutations, fixed energy environment, archive, inherited policies and exact search resume passed.');
process.exit(0);
