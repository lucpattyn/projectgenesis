import assert from 'node:assert/strict';
import {Simulation} from '../server/simulation/simulation.js';
import {ReincarnationController} from '../server/simulation/reincarnation.js';
import {MORPHOLOGY_PROFILES,setMorphologyField} from '../server/simulation/adaptive-morphology.js';
import {captureCheckpoint,decodeCheckpoint,restoreCheckpoint,checkpointFingerprint} from '../server/checkpoints.js';
import {runJob} from '../server/experiments/batch-job.mjs';
import {messageSnapshot} from '../server/simulation/local-messaging.js';
import {cargoTotal} from '../server/simulation/pantry-inventory.js';

function world(mode,cycleTicks=1000) {
 const sim=new Simulation();sim.stop();sim.headlessObservationMode=true;
 Object.assign(sim.config.bond.adaptiveMorphology,MORPHOLOGY_PROFILES['adaptive-foraging']);
 Object.assign(sim.config.bond.foodPantries,{enabled:true,adaptiveReuseEnabled:true,reliableReservesEnabled:true});
 Object.assign(sim.config.bond.loopCirculation,{enabled:true,closureEnabled:true});
 sim.config.bond.organismHarvest.enabled=true;sim.config.bond.localMessaging.mode=mode;
 const controller=new ReincarnationController({seed:160104,cycleTicks,adaptiveMorphologyEnabled:true});
 controller.applyRecipe(sim,controller.chooseRecipe());sim.stop();return {sim,controller};
}
const step=(pair,n=1)=>{for(let i=0;i<n;i++){pair.sim.step();pair.controller.observe(pair.sim);}};
// Default/off mode must retain the pre-layer physical behavior and RNG stream.
const reference=world('reference'),legacy=world('reference');delete legacy.sim.config.bond.localMessaging;
step(reference,280);step(legacy,280);
const clean=value=>JSON.parse(JSON.stringify(value,(key,v)=>key==='localMessaging'?undefined:v));
assert.deepEqual(clean(reference.sim.getSnapshot()),clean(legacy.sim.getSnapshot()));
assert.equal(reference.sim.random.getState(),legacy.sim.random.getState());
assert.equal(reference.sim.localMessagingStats,undefined);

// Build an actual timed world with a paid four-member chain and pending traffic.
const a=world('real',20);a.sim.organisms=a.sim.organisms.slice(0,4);a.sim.bonds.clear();
const zero=Array.from({length:4},()=>[0,0,0,0]);setMorphologyField(a.sim,zero,zero,'messaging-checkpoint-fixture');
for(const [i,m] of a.sim.organisms.entries()) {
 Object.assign(m,{x:10+i*2,y:10,energy:i===0?20:150,lastOperatingExpense:1,pantryEnergyTrend:-1,
  pantryPreviousEnergy:i===0?20:150,foodPantry:{GREEN:i===3?8:0,BLUE:0,RED:0}});
 const tile=a.sim.world.getTile(m.x,m.y);tile.type='EMPTY';tile.resource=null;
 if(i>0){const prev=a.sim.organisms[i-1];a.sim.bonds.set(a.sim.bondKey(prev.id,m.id),{firstId:prev.id,secondId:m.id,reserve:10,strength:1});}
}
step(a,5);
assert.ok(a.sim.localMessagingStats.sent>0);
assert.ok(a.sim.organisms.some(m=>cargoTotal(m)>0),'checkpoint fixture must contain actual in-flight food');
const fingerprint=await checkpointFingerprint();
const capture=pair=>decodeCheckpoint(captureCheckpoint(pair.sim,pair.controller,fingerprint),fingerprint);
const b=world('reference');restoreCheckpoint(b.sim,b.controller,capture(a));
assert.deepEqual(capture(a),capture(b));
for(let i=0;i<25;i++){step(a);step(b);assert.deepEqual(capture(a),capture(b),'message/cargo resume must remain exact');}
assert.ok(a.controller.cycle>0);
assert.ok(a.sim.messageWire.every(wire=>wire.packet.epoch.endsWith(`:${a.sim.messagingEpoch}`)),'no stale epoch after ID remapping');
assert.ok(Math.abs(messageSnapshot(a.sim).residual)<1e-6);
// Small real ecological runs: ledger checks and aligned prefix/serial identity.
const job={seed:160104,ticks:60,cycleTicks:40,sampleEvery:20,profile:'adaptive-foraging',overrides:{'bond.localMessaging.mode':'real'}};
const short=runJob(job),long=runJob({...job,ticks:80}),repeated=runJob(job);
assert.deepEqual(short.outcome,repeated.outcome);
assert.deepEqual(short.outcome.rows,long.outcome.rows.filter(row=>row.elapsed<=60));
assert.ok(short.outcome.maxCargoResidual<1e-6);
console.log('Messaging integration: off/RNG parity, in-flight checkpoint, cycle/epoch safety, cargo/food ledgers and deterministic prefixes passed.');
process.exit(0);
