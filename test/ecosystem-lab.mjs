import assert from 'node:assert/strict';
import {Simulation} from '../server/simulation/simulation.js';
import {ReincarnationController} from '../server/simulation/reincarnation.js';
import {ECO_GENES,HABITATS,checkEcoGenes,baselineEcoGenes,validateProposal} from '../server/simulation/ecosystem-lab.js';
import {validationState,enqueueValidation,acceptValidation} from '../server/simulation/lab-validation.js';
import {evaluatePair,evaluationWorld} from '../server/experiments/lab-evaluator.mjs';
import {captureCheckpoint,decodeCheckpoint,restoreCheckpoint} from '../server/checkpoints.js';
const sim=new Simulation();sim.stop();sim.headlessObservationMode=true;
sim.config.energeticEconomics.accountingMode='strict';
Object.assign(sim.config.bond.foodPantries,{enabled:true,reliableReservesEnabled:true,adaptiveReuseEnabled:true});
sim.config.bond.loopCirculation.enabled=true;sim.config.bond.loopCirculation.closureEnabled=true;
const c=new ReincarnationController({seed:713401,adaptiveMorphologyEnabled:true});
c.autonomousLab=true;c.validatedLab=true;c.ecosystemLab=true;
const sources=new Set(),degrees=new Set();
for(let i=0;i<9;i++) {
 c.generation=i;const recipe=c.chooseRecipe();checkEcoGenes(recipe.labGenes);
 assert.ok(recipe.mutations.length>=3);sources.add(recipe.habitat);degrees.add(recipe.labGenes.maximumDegree);
 c.applyRecipe(sim,recipe);sim.stop();
 assert.equal(sim.config.bond.adaptiveMorphology.maximumDegree,recipe.labGenes.maximumDegree);
 assert.equal(sim.config.collectiveWork.gateCount,HABITATS[recipe.habitat].gates);
 assert.equal(sim.workGates.length,HABITATS[recipe.habitat].gates,'world must actually regenerate the declared gate count');
 enqueueValidation(c,recipe,sim.config);const state=validationState(c),job=state.queue.at(-1);
 const pair=await evaluatePair({...job,ticks:15},301+i,0);assert.equal(pair.parent.opening,pair.candidate.opening);
 const world=evaluationWorld(job,recipe.labGenes,301+i);assert.equal(world.sim.config.food.growthRate,HABITATS[recipe.habitat].growth);world.sim.stop();
 state.queue=[];
}
assert.equal(sources.size,3);assert.ok(degrees.size>1);
assert.throws(()=>checkEcoGenes({maximumDegree:2.3}));assert.throws(()=>checkEcoGenes({flowEfficiency:1}));
assert.throws(()=>validateProposal({id:'bad',habitat:'missing',genes:{},hypothesis:'x'}));
c.pendingDailyProposal=validateProposal({id:'daily-test',habitat:'hazards',genes:{maximumDegree:6,edgeFlow:1.5},hypothesis:'test energy transport'});
const daily=c.chooseRecipe();assert.equal(daily.habitat,'hazards');assert.equal(daily.labGenes.maximumDegree,6);assert.equal(daily.dailyProposalId,'daily-test');assert.equal(c.pendingDailyProposal,null);
const saved=decodeCheckpoint(captureCheckpoint(sim,c,'test'),'test');const copy=new Simulation();copy.stop();const cc=new ReincarnationController();restoreCheckpoint(copy,cc,saved);
assert.equal(cc.lastDailyProposal.id,'daily-test');assert.deepEqual(cc.chooseRecipe(),c.chooseRecipe());
// Habitat winners are independent: no promotion can upgrade another habitat.
const s=validationState(c),recipe={...daily,validationParent:s.habitats.hazards.champion};enqueueValidation(c,recipe,sim.config);const job=s.queue.at(-1);
const m={bondTicks:100,memberTicks:1000,starvation:0,expense:100,work:1};
acceptValidation(c,job,[1,2,3].map(seed=>({seed,parent:{...m},candidate:{...m,bondTicks:120}})));
assert.equal(s.habitats.hazards.champion.name,recipe.name);assert.equal(s.habitats.patches.champion.name,'reference-patches');
console.log('Ecosystem: distinct habitats, eight bounded effective genes, topology variation, matched worlds, separate champions, daily next-cycle proposal and exact checkpoint continuation passed.');process.exit(0);
