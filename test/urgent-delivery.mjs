import assert from 'node:assert/strict';
import {Simulation} from '../server/simulation/simulation.js';
import {prepareFoodPantries} from '../server/simulation/food-pantries.js';
import {validateDelivery} from '../server/simulation/pantry-delivery.js';
import {stock} from '../server/simulation/pantry-inventory.js';
import {processLocalMessaging,messageSnapshot} from '../server/simulation/local-messaging.js';
import {pantryNetwork} from '../server/simulation/food-pantries.js';

function fixture(policy) {
 const sim=new Simulation();sim.stop();sim.headlessObservationMode=true;
 Object.assign(sim.config.bond.adaptiveMorphology,{enabled:true,alignedBudgetsEnabled:true,flowEfficiency:.98});
 Object.assign(sim.config.bond.foodPantries,{enabled:true,adaptiveReuseEnabled:true,reliableReservesEnabled:true,
  deliveryPolicy:policy,deliveryAuditEnabled:true,spoilage:{GREEN:0,BLUE:0,RED:0}});
 sim.organisms=sim.organisms.slice(0,3);sim.bonds.clear();
 const [comfortable,critical,donor]=sim.organisms;
 for(const [i,m] of sim.organisms.entries())Object.assign(m,{x:10+2*i,y:10,
  energy:i===0?1.5:i===1?.6:100,lastOperatingExpense:1,pantryEnergyTrend:0,
  pantryPreviousEnergy:i===0?1.5:i===1?.6:100,foodPantry:{GREEN:i===2?.6:0,BLUE:0,RED:0}});
 // Both recipients are physically adjacent to this donor (range two).
 comfortable.x=12;comfortable.y=12;critical.x=12;critical.y=10;donor.x=14;donor.y=10;
 for(const m of [comfortable,critical])sim.bonds.set(sim.bondKey(m.id,donor.id),
  {firstId:m.id,secondId:donor.id,reserve:10,strength:1});
 return sim;
}
const owned=s=>s.organisms.reduce((v,m)=>v+m.energy+Object.values(stock(m)).reduce((a,b)=>a+b,0),0)
 +[...s.bonds.values()].reduce((v,e)=>v+e.reserve,0);
for(const mode of ['reference','local-only']) {
 const baseline=fixture('legacy'),urgent=fixture('urgent');
 for(const sim of [baseline,urgent])sim.config.bond.localMessaging.mode=mode;
 const start=owned(urgent),rng=urgent.random.getState();
 prepareFoodPantries(baseline);prepareFoodPantries(urgent);
 assert.ok(baseline.organisms[1].energy<1,'array-order allocation leaves the critical member below its next operating bill');
 assert.ok(urgent.organisms[1].energy>=1,'urgency gives that existing meal to the member whose buffer runs out first');
 assert.ok(Math.abs(start-owned(urgent)-urgent.pantryStats.transferLoss)<1e-8);
 assert.equal(urgent.random.getState(),rng,'scheduling must not consume ecological randomness');
 assert.equal(urgent.pantryStats.deliveryCriticalWithAdjacentStock??0,0);
 if(mode==='local-only')for(const used of urgent.pantryOutboundThisTick.values())assert.ok(used<=.5+1e-9);
}
const invalid=fixture('wrong');assert.throws(()=>validateDelivery(invalid),/Unknown/);
const disconnected=fixture('urgent');disconnected.bonds.clear();prepareFoodPantries(disconnected);
assert.equal(disconnected.organisms[1].energy,.6,'no transfer across a missing edge');
// Competing remote advertisements: donor only sees the received packets.
for(const policy of ['legacy','urgent']) {
 const sim=fixture(policy);sim.config.bond.localMessaging.mode='real';sim.simulationTicks=10;sim.messagingEpoch=0;
 const [relay,remote,donor]=sim.organisms;relay.x=12;relay.y=10;relay.energy=100;
 remote.x=10;remote.y=10;donor.x=14;donor.y=10;sim.bonds.clear();
 for(const [a,b] of [[remote,relay],[relay,donor]])sim.bonds.set(sim.bondKey(a.id,b.id),
  {firstId:a.id,secondId:b.id,reserve:10,strength:1});
 for(const m of sim.organisms)m.localMessages={routes:new Map(),seen:new Map(),sequence:0,lastAdvertised:10};
 for(const [id,created,deadline] of [['old',1,80],['urgent',2,12]]) {
  const packet={id,epoch:`${sim.seed}:0`,origin:remote.id,created,expires:100,hops:2,amount:.5,deadline};
  donor.localMessages.routes.set(id,{packet,via:relay.id,sent:new Set(),supplied:0,used:0});
 }
 const opening=owned(sim);processLocalMessaging(sim,pantryNetwork(sim));
 assert.equal(relay.messageCargo[0].request,policy==='urgent'?'urgent':'old');
 assert.equal(relay.messageCargo[0].readyAt,11,'new cargo cannot traverse a second hop now');
 assert.ok(Math.abs(messageSnapshot(sim).residual)<1e-9);
 const held=relay.messageCargo.reduce((v,c)=>v+c.amount,0);
 assert.ok(Math.abs(opening-owned(sim)-held-sim.pantryStats.transferLoss-sim.localMessagingStats.communicationCost)<1e-8);
}
console.log('Urgency scheduling: existing food reaches critical member first; no extra energy, transport bandwidth, RNG or remote transfer.');
process.exit(0);
