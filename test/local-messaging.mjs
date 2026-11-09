import assert from 'node:assert/strict';
import {Simulation} from '../server/simulation/simulation.js';
import {prepareFoodPantries,pantrySnapshot,loseDeadPantry} from '../server/simulation/food-pantries.js';
import {messageSnapshot,resetLocalMessaging,validateMessaging} from '../server/simulation/local-messaging.js';
import {cargoTotal,storedTotal} from '../server/simulation/pantry-inventory.js';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
function fixture(mode) {
 const sim=new Simulation();sim.stop();sim.headlessObservationMode=true;sim.seed=1;
 sim.organisms=sim.organisms.slice(0,4);sim.bonds.clear();
 Object.assign(sim.config.bond.adaptiveMorphology,{enabled:true,alignedBudgetsEnabled:true,flowEfficiency:.98});
 Object.assign(sim.config.bond.foodPantries,{enabled:true,adaptiveReuseEnabled:true,reliableReservesEnabled:true,
   spoilage:{GREEN:0,BLUE:0,RED:0}});
 Object.assign(sim.config.bond.localMessaging,{mode,cooldownTicks:32,lifetimeTicks:64,hopLimit:6,sendsPerTick:4});
 for(const [i,m] of sim.organisms.entries())Object.assign(m,{x:10+i*2,y:10,energy:i===0?10:100,
  lastOperatingExpense:1,pantryEnergyTrend:-1,pantryPreviousEnergy:i===0?10:100,foodPantry:{GREEN:i===3?8:0,BLUE:0,RED:0}});
 for(let i=0;i<3;i++) {
  const a=sim.organisms[i],b=sim.organisms[i+1];
  sim.bonds.set(sim.bondKey(a.id,b.id),{firstId:a.id,secondId:b.id,reserve:10,strength:1});
 }
 sim.pantryStats=null;sim.localMessagingStats=null;sim.messageWire=[];
 return sim;
}
function step(sim,opening=8) {
 sim.simulationTicks++;prepareFoodPantries(sim);
 const m=messageSnapshot(sim),p=pantrySnapshot(sim);
 close(m.residual,0);close(opening+p.deposited,p.stored+p.memberDelivered+p.bondDelivered+p.spoiled+p.transferLoss+p.deathLost);
 for(const used of sim.pantryOutboundThisTick?.values()??[])assert.ok(used<=sim.config.bond.foodPantries.transferPerTick+1e-9);
 return m;
}
const real=fixture('real'),shuffled=fixture('shuffled'),local=fixture('local-only');
const initialBody=real.organisms.reduce((sum,m)=>sum+m.energy,0),rng=real.random.getState();
let firstUseful=null;
for(let i=1;i<=12;i++) {
 const r=step(real);step(shuffled);step(local);
 if(r.usefulConsumed>0&&firstUseful===null)firstUseful=i;
}
assert.ok(firstUseful>=7,'a request and its food response cannot teleport across a three-edge chain');
assert.ok(messageSnapshot(real).usefulConsumed>0,'remote genuine hunger must cause useful delivery');
assert.equal(messageSnapshot(shuffled).usefulConsumed,0,'permuted need must not be credited as genuine hunger');
assert.equal(messageSnapshot(local).usefulConsumed??0,0);
assert.equal(local.organisms[0].energy,10,'local-only must not use centralized hunger gradient');
assert.deepEqual(messageSnapshot(real).envelopes,messageSnapshot(shuffled).envelopes,'fixed-graph envelope control');
close(messageSnapshot(real).communicationCost,messageSnapshot(shuffled).communicationCost);
close(messageSnapshot(real).communicationCost,messageSnapshot(real).sent*real.config.bond.localMessaging.hopCost);
close(real.organisms.reduce((sum,m)=>sum+m.energy,0),initialBody+real.pantryStats.memberDelivered-messageSnapshot(real).communicationCost);
assert.equal(real.random.getState(),rng,'protocol and shuffle control must not consume ecological RNG');
// Physical ownership, death and cycle cleanup.
const owned=real.organisms.find(m=>cargoTotal(m)>0);assert.ok(owned);
const totalBefore=storedTotal(owned),cargoBefore=cargoTotal(owned);
owned.alive=false;loseDeadPantry(real,owned);
close(real.pantryStats.deathLost,totalBefore);close(messageSnapshot(real).cargoDeathLost,cargoBefore);
owned.alive=true;close(messageSnapshot(real).residual,0);
const stockBefore=pantrySnapshot(shuffled).stored;
resetLocalMessaging(shuffled);close(pantrySnapshot(shuffled).stored,stockBefore);
assert.ok(shuffled.organisms.every(m=>!m.messageCargo&&!m.localMessages));assert.equal(shuffled.messageWire.length,0);
const broken=fixture('real');for(let i=0;i<5;i++)step(broken);
broken.bonds.clear();for(let i=0;i<3;i++)step(broken);
assert.ok(broken.organisms.every(m=>cargoTotal(m)===0),'broken routes release food locally');
const unaffordable=fixture('real');for(const m of unaffordable.organisms)m.energy=0;
unaffordable.organisms[3].foodPantry={GREEN:0,BLUE:0,RED:8};
step(unaffordable);assert.equal(messageSnapshot(unaffordable).sent,0);
const replay=fixture('real');step(replay);
replay.messageWire.push(...structuredClone(replay.messageWire));step(replay);
assert.ok(messageSnapshot(replay).duplicates>0);
const expiring=fixture('real');step(expiring);expiring.simulationTicks+=100;step(expiring);
assert.ok(messageSnapshot(expiring).expired>0);
const dormant=fixture('real');for(const edge of dormant.bonds.values())edge.dormant=true;
step(dormant);assert.equal(messageSnapshot(dormant).sent,0);
const reference=fixture('reference');const stateBefore=reference.random.getState();step(reference);
assert.equal(reference.localMessagingStats,null);assert.equal(reference.random.getState(),stateBefore);
reference.config.bond.localMessaging.hopCost=0;assert.throws(()=>validateMessaging(reference),/positive/);
const competing=fixture('real');competing.organisms[2].foodPantry.BLUE=8;
for(let i=0;i<20;i++)step(competing,16);
assert.ok(messageSnapshot(competing).committed>0);
assert.ok(competing.organisms.every(m=>storedTotal(m)<=competing.config.organism.foodEnergy*.5+1e-9));
const crowded=fixture('real');step(crowded);
const template=crowded.messageWire[0];
crowded.messageWire=Array.from({length:100},(_,i)=>({...template,packet:{...template.packet,id:`fixture-${i}`}}));
step(crowded);assert.ok(messageSnapshot(crowded).queueDrops>0);
assert.ok(crowded.organisms.every(m=>(m.localMessages?.routes.size??0)<=32&&(m.localMessages?.seen.size??0)<=64));
console.log(JSON.stringify({firstUsefulTick:firstUseful,realUseful:messageSnapshot(real).usefulConsumed,
 shuffledUseful:0,equalEnvelopes:true,messageCost:messageSnapshot(real).communicationCost}));
console.log('Messaging: paid one-hop signals/cargo, genuine/shuffled matched envelopes, no remote hunger fallback, ownership/loss, bandwidth, death/reset, invalid links, expiry/replay, unaffordable/dormant/off controls passed.');
process.exit(0);
