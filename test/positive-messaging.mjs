import assert from 'node:assert/strict';
import {Simulation} from '../server/simulation/simulation.js';
import {prepareFoodPantries,pantryNetwork} from '../server/simulation/food-pantries.js';
import {processLocalMessaging,messageSnapshot} from '../server/simulation/local-messaging.js';
import {ReincarnationController} from '../server/simulation/reincarnation.js';
import {captureCheckpoint,decodeCheckpoint,restoreCheckpoint,checkpointFingerprint} from '../server/checkpoints.js';
function fixture(positiveOnly,hunger=false){
 const sim=new Simulation();sim.stop();sim.headlessObservationMode=true;
 Object.assign(sim.config.bond.adaptiveMorphology,{enabled:true,alignedBudgetsEnabled:true});
 Object.assign(sim.config.bond.foodPantries,{enabled:true,adaptiveReuseEnabled:true,reliableReservesEnabled:true,spoilage:{GREEN:0,BLUE:0,RED:0}});
 Object.assign(sim.config.bond.localMessaging,{mode:'real',positiveOnly,cooldownTicks:16,lifetimeTicks:64});
 sim.organisms=sim.organisms.slice(0,4);sim.bonds.clear();
 for(const [i,m]of sim.organisms.entries()){
  Object.assign(m,{x:10+2*i,y:10,energy:hunger&&i===0?10:100,lastOperatingExpense:1,
   pantryEnergyTrend:hunger&&i===0?-1:0,pantryPreviousEnergy:hunger&&i===0?10:100,foodPantry:{GREEN:i===3?8:0,BLUE:0,RED:0}});
  if(i){const a=sim.organisms[i-1];sim.bonds.set(sim.bondKey(a.id,m.id),{firstId:a.id,secondId:m.id,reserve:10,strength:1});}
 }
 return sim;
}
const old=fixture(false),quiet=fixture(true),rng=quiet.random.getState();
for(let t=1;t<=40;t++)for(const s of [old,quiet]){s.simulationTicks=t;processLocalMessaging(s,pantryNetwork(s));}
assert.ok(messageSnapshot(old).sent>0);assert.equal(messageSnapshot(quiet).sent,0);
assert.equal(messageSnapshot(quiet).communicationCost,0);assert.equal(quiet.random.getState(),rng);
assert.ok(messageSnapshot(quiet).suppressedZero>0);
const hungry=fixture(true,true);let first;
for(let t=1;t<=12;t++){
 hungry.simulationTicks=t;prepareFoodPantries(hungry);
 const s=messageSnapshot(hungry);assert.ok(Math.abs(s.residual)<1e-8);
 if(s.usefulConsumed>0&&!first)first=t;
 for(const used of hungry.pantryOutboundThisTick.values())assert.ok(used<=.5+1e-9);
}
assert.ok(first>=7&&first<=12,'positive-only must retain paid multi-hop demand/food latency');
assert.ok(messageSnapshot(hungry).communicationCost>0,'real requests still pay');
const at12={useful:messageSnapshot(hungry).usefulConsumed,cost:messageSnapshot(hungry).communicationCost};
const fingerprint=await checkpointFingerprint(),controller=new ReincarnationController({seed:hungry.seed});
const capture=(s,c)=>decodeCheckpoint(captureCheckpoint(s,c,fingerprint),fingerprint);
const restored=fixture(false),restoredController=new ReincarnationController({seed:0});
restoreCheckpoint(restored,restoredController,capture(hungry,controller));
assert.equal(restored.config.bond.localMessaging.positiveOnly,true);
for(let t=13;t<=40;t++){
 for(const s of [hungry,restored]){s.simulationTicks=t;prepareFoodPantries(s);}
 assert.deepEqual(capture(hungry,controller),capture(restored,restoredController),'positive-only pending cargo, queues and cooldown survive checkpoint');
}
console.log(JSON.stringify({zeroDemandOldCost:messageSnapshot(old).communicationCost,zeroDemandPositiveOnlyCost:0,
 firstUsefulTick:first,usefulAt12:at12.useful,costAt12:at12.cost,checkpointReplayThroughTick:40}));
console.log('Positive-only periodic requests: no zero-demand broadcast, real paid delayed delivery, bounds, ownership and RNG passed.');
process.exit(0);
