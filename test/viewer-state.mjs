import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {Simulation} from '../server/simulation/simulation.js';
import {ReincarnationController} from '../server/simulation/reincarnation.js';
import {MORPHOLOGY_PROFILES} from '../server/simulation/adaptive-morphology.js';
import {viewerState} from '../server/viewer-state.js';
const sim=new Simulation();sim.stop();
Object.assign(sim.config.bond.adaptiveMorphology,MORPHOLOGY_PROFILES['adaptive-foraging']);
Object.assign(sim.config.bond.foodPantries,{enabled:true,reliableReservesEnabled:true});
Object.assign(sim.config.bond.loopCirculation,{enabled:true,closureEnabled:true});
const controller=new ReincarnationController({seed:160104,adaptiveMorphologyEnabled:true});
controller.applyRecipe(sim,controller.chooseRecipe());sim.stop();
for(let i=0;i<250;i++)sim.step();
const full={...sim.getSnapshot(),reincarnation:controller.snapshot(sim)};
const before=JSON.stringify(full),rng=sim.random.getState();
const selected=full.organisms.at(-1).id,compact=viewerState(full,selected);
assert.equal(JSON.stringify(full),before,'projection must not modify research or physical state');
assert.equal(sim.random.getState(),rng);
for(const key of ['world','markers','bonds','facets','morphologyEnvironment'])assert.deepEqual(compact[key],full[key]);
assert.deepEqual(compact.organisms.find(m=>m.id===selected),full.organisms.find(m=>m.id===selected));
assert.equal(compact.organisms.filter(m=>m.brain).length,1,'only selected brain is sent');
assert.equal(viewerState(full,-999).projection.selectedOrganismId,full.organisms[0].id,'dead/missing selection falls back');
for(const member of compact.organisms) {
 assert.ok(Array.isArray(member.capabilities));assert.ok(Number.isFinite(member.x)&&Number.isFinite(member.energy));
}
assert.ok(compact.energyLogistics.timeSeries.length<=60);
assert.ok(Buffer.byteLength(JSON.stringify(compact))<Buffer.byteLength(before));
console.log(JSON.stringify({fixture:'seed 160104, tick 250',population:full.organisms.length,
 fullBytes:Buffer.byteLength(before),viewerBytes:Buffer.byteLength(JSON.stringify(compact)),
 fullGzipBytes:gzipSync(before).length,viewerGzipBytes:gzipSync(JSON.stringify(compact)).length}));
console.log('Viewer selection, visual fidelity, history bounds, immutable state and payload reduction passed.');
process.exit(0);
