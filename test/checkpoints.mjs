import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Simulation} from '../server/simulation/simulation.js';
import {ReincarnationController} from '../server/simulation/reincarnation.js';
import {MORPHOLOGY_PROFILES,setMorphologyField} from '../server/simulation/adaptive-morphology.js';
import {createSeededRandom} from '../server/simulation/utils.js';
import {checkpointFingerprint,captureCheckpoint,decodeCheckpoint,restoreCheckpoint,checkpointWriter,loadCheckpoint} from '../server/checkpoints.js';

const fingerprint=await checkpointFingerprint();
function scene(seed=160104) {
  const sim=new Simulation();sim.stop();
  Object.assign(sim.config.bond.adaptiveMorphology,MORPHOLOGY_PROFILES['adaptive-foraging']);
  Object.assign(sim.config.bond.foodPantries,{enabled:true,reliableReservesEnabled:true});
  Object.assign(sim.config.bond.loopCirculation,{enabled:true,closureEnabled:true});
  sim.config.bond.reproductionRunway.enabled=true;
  const controller=new ReincarnationController({seed,cycleTicks:20,adaptiveMorphologyEnabled:true});
  controller.applyRecipe(sim,controller.chooseRecipe());sim.stop();
  return {sim,controller};
}
const step=({sim,controller},n)=>{for(let i=0;i<n;i++){sim.step();controller.observe(sim);}};
const state=pair=>decodeCheckpoint(captureCheckpoint(pair.sim,pair.controller,fingerprint),fingerprint);
const rng=createSeededRandom(0),legacy=(()=>{let s=0;return()=>{s+=0x6d2b79f5;let v=s;v=Math.imul(v^(v>>>15),v|1);v^=v+Math.imul(v^(v>>>7),v|61);return((v^(v>>>14))>>>0)/4294967296;};})();
for(let i=0;i<10000;i++)assert.equal(rng(),legacy(),'RNG instrumentation must preserve old sequences');
const savedRng=rng.getState(),next=rng();rng.setState(savedRng);assert.equal(rng(),next);

const original=scene();step(original,17);
const field=Array.from({length:4},(_,y)=>Array.from({length:4},(_,x)=>(x+y)/6));
setMorphologyField(original.sim,field,field.map(row=>row.map(()=>0)),'checkpoint-fixture');
original.sim.organisms[0].foodPantry={GREEN:3,BLUE:2,RED:1};
original.sim.checkpointFixture={infinity:Infinity,nan:NaN,missing:undefined,large:12345678901234567890n};
const opening=state(original),restored=scene(999);
restoreCheckpoint(restored.sim,restored.controller,opening);
assert.equal(restored.sim.timer,null,'restore must not start time implicitly');
assert.equal(restored.sim.world.random,restored.sim.random);
assert.equal(restored.sim.organisms[0].random,restored.sim.random);
assert.equal(restored.sim.world.environment.fertility,restored.sim.world.fertility,'layer alias survives');
assert.deepEqual(state(restored),state(original));
for(let i=0;i<45;i++) {
  step(original,1);step(restored,1);
  assert.deepEqual(state(restored),state(original),`resume diverged at step ${i}`);
}
assert.ok(original.controller.cycle>=3,'comparison must span cycle boundaries');
assert.equal(state(original).randomState,state(restored).randomState);
const automatic=scene(160121);step(automatic,7);
automatic.sim.resourcePatchState.patches[0].remaining=0;
const autoRestored=scene(2);restoreCheckpoint(autoRestored.sim,autoRestored.controller,state(automatic));
assert.notEqual(autoRestored.sim.resourcePatchState.random,autoRestored.sim.random,'independent patch RNG remains independent');
for(let i=0;i<10;i++) {
 step(automatic,1);step(autoRestored,1);assert.deepEqual(state(automatic),state(autoRestored),'independent RNG relocation resume');
}
const grown=scene();grown.controller.cycleTicks=1000;step(grown,250);
assert.ok(grown.sim.bonds.size>0,'grown fixture must contain real structures');
grown.controller.cycleTicks=252;
const grownRestored=scene(3);restoreCheckpoint(grownRestored.sim,grownRestored.controller,state(grown));
for(let i=0;i<6;i++) {
 step(grown,1);step(grownRestored,1);assert.deepEqual(state(grown),state(grownRestored),'grown structure/cargo carry must resume exactly');
}
assert.ok(grown.controller.lastCarry?.members>=4,'test must actually carry a qualifying structure');
assert.throws(()=>decodeCheckpoint(captureCheckpoint(original.sim,original.controller,fingerprint),'wrong'),/incompatible/);
const damaged=JSON.parse(captureCheckpoint(original.sim,original.controller,fingerprint));damaged.sha256='bad';
assert.throws(()=>decodeCheckpoint(JSON.stringify(damaged),fingerprint),/checksum/);
const directory=await mkdtemp(join(tmpdir(),'genesis-checkpoint-test-')),path=join(directory,'world.json');
const writer=checkpointWriter(path,fingerprint),first=captureCheckpoint(original.sim,original.controller,fingerprint);
await writer.save(first);step(original,1);
const second=captureCheckpoint(original.sim,original.controller,fingerprint);
await writer.save(second);assert.equal((await loadCheckpoint(path,fingerprint)).source,path);
await writeFile(path,'corrupt fixture');
const recovered=await loadCheckpoint(path,fingerprint);
assert.equal(recovered.source,`${path}.previous`);
assert.deepEqual(recovered.state,decodeCheckpoint(first,fingerprint));
await writer.save(second);
assert.deepEqual(decodeCheckpoint(await readFile(`${path}.previous`,'utf8'),fingerprint),decodeCheckpoint(first,fingerprint),
  'recovery copy must not be replaced by corrupt primary');
const writes=[];
for(let i=0;i<4;i++){step(original,1);writes.push(writer.save(captureCheckpoint(original.sim,original.controller,fingerprint)));}
await Promise.all(writes);await writer.flush();
assert.deepEqual((await loadCheckpoint(path,fingerprint)).state,state(original),'latest pending snapshot must win');
await writeFile(path,'bad');await writeFile(`${path}.previous`,'also bad');
await assert.rejects(loadCheckpoint(path,fingerprint),/Cannot resume/);
assert.equal(await loadCheckpoint(join(directory,'missing.json'),fingerprint),null);
console.log('Checkpoint RNG, exact multi-cycle resume, fields/inventories, aliases, checksums, atomic recovery and bounded writer passed.');
process.exit(0);
