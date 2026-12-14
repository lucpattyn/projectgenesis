import {stock,total,cargoTotal,storedTotal,stats,loss,operatingTarget,foodMarker,
 messagingMode,remainingBandwidth,spendBandwidth} from './pantry-inventory.js';
import {runway} from './pantry-delivery.js';

export const MESSAGE_MODES=['reference','local-only','real','shuffled'];
const ROUTES=32,SEEN=64,CARGO=32;
const counters=sim=>(sim.localMessagingStats??={advertisements:0,positiveAdvertisements:0,sent:0,received:0,
 communicationCost:0,duplicates:0,expired:0,queueDrops:0,invalidLinks:0,unaffordable:0,
 committed:0,forwarded:0,arrived:0,usefulConsumed:0,released:0,cargoSpoiled:0,cargoDeathLost:0,
 cargoTransferLoss:0,fulfilled:0,arrivalCount:0,latencySum:0,envelopes:[]});
const node=m=>(m.localMessages??={routes:new Map(),seen:new Map(),sequence:0,lastAdvertised:-Infinity});
const ownNeed=(sim,m)=>Math.max(0,operatingTarget(sim,m)-m.energy-(stock(m).GREEN+stock(m).BLUE));
const rotate=(array,offset)=>array.length?[...array.slice(offset%array.length),...array.slice(0,offset%array.length)]:[];

export function validateMessaging(sim) {
 const p=sim.config.bond.localMessaging;
 if(!p||!MESSAGE_MODES.includes(p.mode))throw new Error('Unknown local messaging mode');
 if(p.positiveOnly!==undefined&&typeof p.positiveOnly!=='boolean')throw new Error('Positive-only scheduling requires a boolean');
 if(p.mode!=='reference'&&(!sim.config.bond.adaptiveMorphology.enabled||!sim.config.bond.foodPantries.enabled
   ||!sim.config.bond.foodPantries.adaptiveReuseEnabled))throw new Error('Local messaging requires adaptive pantry reuse');
 for(const [key,max] of Object.entries({hopLimit:8,lifetimeTicks:128,cooldownTicks:128,sendsPerTick:4}))
  if(!Number.isSafeInteger(p[key])||p[key]<1||p[key]>max)throw new Error(`Invalid messaging ${key}`);
 if(!Number.isFinite(p.hopCost)||p.hopCost<=0||p.hopCost>1)throw new Error('Communication must have positive bounded cost');
}

// Called BEFORE old organisms are discarded/remapped. Carried members are the
// same objects, so their tagged food becomes ordinary stock exactly once.
export function resetLocalMessaging(sim) {
 if(sim.messagingEpoch===undefined&&!sim.localMessagingStats&&messagingMode(sim)==='reference')return;
 for(const member of sim.organisms??[]) {
  for(const entry of member.messageCargo??[])stock(member)[entry.color]+=entry.amount;
  delete member.messageCargo;delete member.localMessages;
 }
 sim.messagingEpoch=(sim.messagingEpoch??0)+1;
 sim.messageWire=[];sim.localMessagingStats=null;sim.pantryOutboundThisTick=null;sim.localMessagingTick=null;
}

export function messageSnapshot(sim) {
 const mode=messagingMode(sim),s=sim.localMessagingStats;
 const held=(sim.organisms??[]).filter(m=>m.alive).reduce((sum,m)=>sum+cargoTotal(m),0);
 return {mode,...s,heldCargo:held,residual:s?s.committed-held-s.usefulConsumed-s.released
   -s.cargoSpoiled-s.cargoDeathLost-s.cargoTransferLoss:0};
}

export function processLocalMessaging(sim,network) {
 const mode=messagingMode(sim);
 if(mode==='reference'||mode==='local-only')return;
 validateMessaging(sim);
 if(sim.localMessagingTick===sim.simulationTicks)return;
 sim.localMessagingTick=sim.simulationTicks;sim.messagingEpoch??=0;
 const tick=sim.simulationTicks,epoch=`${sim.seed}:${sim.messagingEpoch}`,p=sim.config.bond.localMessaging,s=counters(sim);
 const {members,neighbors}=network,capacity=sim.config.organism.foodEnergy*sim.config.bond.foodPantries.capacityMealsPerMember;
 const validLink=(from,to)=>neighbors.get(from)?.some(m=>m.id===to)??false;
 const queue=sim.messageWire??[];sim.messageWire=[];
 // Consume/release only cargo already owned at this tick's start. New food is
 // marked readyAt=tick+1 and cannot be relayed/consumed by a later loop actor.
 const openingCargo=new Map([...members].map(([id,m])=>[id,[...(m.messageCargo??[])]]));
 for(const member of members.values()) {
  const state=node(member);
  for(const [id,route] of state.routes)if(route.packet.expires<=tick||route.packet.epoch!==epoch){state.routes.delete(id);s.expired++;}
  for(const [id,expires] of state.seen)if(expires<=tick)state.seen.delete(id);
  for(const entry of openingCargo.get(member.id)) {
   const spoiled=entry.amount*sim.config.bond.foodPantries.spoilage[entry.color];
   entry.amount-=spoiled;s.cargoSpoiled+=spoiled;stats(sim).spoiled+=spoiled;loss(sim,'pantrySpoilage',spoiled);
   if(entry.readyAt>tick)continue;
   const route=state.routes.get(entry.request);
   if(entry.epoch!==epoch||entry.expires<=tick||!route
    ||(entry.origin!==member.id&&!validLink(member.id,route.via))) {
    stock(member)[entry.color]+=entry.amount;s.released+=entry.amount;entry.amount=0;continue;
   }
   if(entry.origin===member.id) {
    const amount=Math.min(entry.amount,Math.max(0,operatingTarget(sim,member)-member.energy));
    const useful=Math.min(amount,Math.max(0,route.packet.amount-route.used));
    creditEnergy(sim,member,useful);stats(sim).memberDelivered+=useful;s.usefulConsumed+=useful;route.used+=useful;
    s.arrived+=entry.amount;s.arrivalCount++;s.latencySum+=tick-entry.created;
    const rest=entry.amount-useful;stock(member)[entry.color]+=rest;s.released+=rest;
    foodMarker(sim,member,member,useful,entry.color,'pantry-release');entry.amount=0;
    if(!route.fulfilled&&route.packet.amount>0&&route.used+1e-9>=route.packet.amount){route.fulfilled=true;s.fulfilled++;}
   }
  }
  member.messageCargo=(member.messageCargo??[]).filter(entry=>entry.amount>0);
 }
 // Deliver yesterday's paid signals. Physical link failures are not free
 // retransmissions, and no remote origin's current hunger/aliveness is queried.
 for(const wire of queue) {
  const recipient=members.get(wire.to),packet=wire.packet;
  if(!recipient||!validLink(wire.from,wire.to)){s.invalidLinks++;continue;}
  if(packet.epoch!==epoch||packet.expires<=tick||packet.hops>p.hopLimit){s.expired++;continue;}
  const state=node(recipient);
  if(state.seen.has(packet.id)){s.duplicates++;continue;}
  if(state.routes.size>=ROUTES||state.seen.size>=SEEN){s.queueDrops++;continue;}
  state.seen.set(packet.id,packet.expires);
  state.routes.set(packet.id,{packet,via:wire.from,sent:new Set(),supplied:0,used:0});s.received++;
 }
 const actors=rotate([...members.values()],tick%Math.max(1,members.size));
 const eligible=actors.filter(m=>(neighbors.get(m.id)?.length??0)>0);
 // Negative control ONLY: rotate reported needs across all bonded advertisers,
 // including zero needs. Real reports read only their own node's state.
 const shuffled=new Map();
 if(mode==='shuffled') {
  const sorted=[...eligible].sort((a,b)=>a.id-b.id),reported=sorted.map(m=>ownNeed(sim,m));
  const shift=sorted.length>1?1+((Math.floor(tick/p.cooldownTicks)+sim.seed)%(sorted.length-1)):0;
  for(let i=0;i<sorted.length;i++)shuffled.set(sorted[i].id,reported[(i+shift)%sorted.length]);
 }
 for(const member of eligible) {
  const state=node(member);
  if(tick-state.lastAdvertised<p.cooldownTicks||state.routes.size>=ROUTES||state.seen.size>=SEEN)continue;
  const amount=mode==='shuffled'?(shuffled.get(member.id)??0):ownNeed(sim,member);
  // Optional periodic positive-only schedule. Still use the normal cooldown:
  // this is not a free event-trigger or a per-tick retry storm.
  if(p.positiveOnly&&amount<=1e-9){state.lastAdvertised=tick;s.suppressedZero=(s.suppressedZero??0)+1;continue;}
  const packet={id:`${epoch}:${member.id}:${++state.sequence}`,epoch,origin:member.id,created:tick,
   expires:tick+p.lifetimeTicks,hops:0,amount:Math.min(capacity,amount)};
  if(sim.config.bond.foodPantries.deliveryPolicy==='urgent')
   packet.deadline=tick+Math.min(p.lifetimeTicks,Math.max(1,runway(member)));
  state.lastAdvertised=tick;state.seen.set(packet.id,packet.expires);
  state.routes.set(packet.id,{packet,via:null,sent:new Set(),supplied:0,used:0});
  s.advertisements++;if(packet.amount>0)s.positiveAdvertisements++;
 }
 // Forwarding order/budgets do not depend on need content. Only donor decisions
 // use it. Equal frozen worlds therefore have identical real/shuffled envelopes.
 for(const member of actors) {
  const state=node(member);let sends=0;
  const routes=rotate([...state.routes.values()].sort((a,b)=>a.packet.created-b.packet.created||a.packet.id.localeCompare(b.packet.id)),tick%Math.max(1,state.routes.size));
  for(const route of routes)for(const neighbor of rotate(neighbors.get(member.id)??[],tick%Math.max(1,neighbors.get(member.id)?.length??0))) {
   if(sends>=p.sendsPerTick)break;
   if(route.packet.hops>=p.hopLimit||neighbor.id===route.via||route.sent.has(neighbor.id))continue;
   if(member.energy-p.hopCost<Math.max(0,member.lastOperatingExpense??0)){s.unaffordable++;continue;}
   member.energy-=p.hopCost;
   member.energyLedger.expenses.communication=(member.energyLedger.expenses.communication??0)+p.hopCost;
   sim.energyEconomics.expenses.communication=(sim.energyEconomics.expenses.communication??0)+p.hopCost;
   s.communicationCost+=p.hopCost;s.sent++;sends++;route.sent.add(neighbor.id);
   sim.messageWire.push({from:member.id,to:neighbor.id,packet:{...route.packet,hops:route.packet.hops+1}});
   s.envelopes.push({tick,from:member.id,to:neighbor.id,id:route.packet.id});if(s.envelopes.length>128)s.envelopes.shift();
   if(!sim.headlessObservationMode&&(sim.messageMarkersThisTick??0)<8) {
    sim.messageMarkersThisTick=(sim.messageMarkersThisTick??0)+1;
    sim.energyTransfers.push({fromId:member.id,toId:neighbor.id,amount:p.hopCost,kind:'local-request',ttl:3});
   }
  }
 }
 function move(member,receiver,entry,available) {
  if(entry.readyAt>tick||!validLink(member.id,receiver.id))return 0;
  receiver.messageCargo??=[];
  let target=receiver.messageCargo.find(c=>c.request===entry.request&&c.color===entry.color&&c.readyAt===tick+1);
  if(!target&&receiver.messageCargo.length>=CARGO){s.queueDrops++;return 0;}
  const efficiency=sim.config.bond.adaptiveMorphology.flowEfficiency;
  const amount=Math.max(0,Math.min(available,remainingBandwidth(sim,member),(capacity-storedTotal(receiver))/efficiency));
  if(!amount)return 0;
  if(!target){target={...entry,amount:0,readyAt:tick+1};receiver.messageCargo.push(target);}
  target.amount+=amount*efficiency;spendBandwidth(sim,member,amount);
  const lost=amount*(1-efficiency);s.cargoTransferLoss+=lost;s.forwarded+=amount*efficiency;
  stats(sim).transferLoss+=lost;stats(sim).routed+=amount*efficiency;stats(sim).routingTransfers++;
  loss(sim,'pantryTransfer',lost);foodMarker(sim,member,receiver,amount*efficiency,entry.color,'pantry-message');
  return amount;
 }
 for(const member of actors) {
  const state=node(member);
  for(const entry of openingCargo.get(member.id)) {
   if(entry.amount<=0||entry.readyAt>tick||entry.origin===member.id)continue;
   const route=state.routes.get(entry.request),receiver=members.get(route?.via);
   if(receiver)entry.amount-=move(member,receiver,entry,entry.amount);
  }
  member.messageCargo=(member.messageCargo??[]).filter(entry=>entry.amount>0);
  let routes=rotate([...state.routes.values()].filter(r=>r.via!==null&&r.packet.amount>r.supplied)
    .sort((a,b)=>a.packet.created-b.packet.created||a.packet.id.localeCompare(b.packet.id)),tick%Math.max(1,state.routes.size));
  // Only locally received advertisements are ranked. No donor reads a remote
  // organism's current state; stale deadlines cannot make extra food/bandwidth.
  if(sim.config.bond.foodPantries.deliveryPolicy==='urgent')
   routes.sort((a,b)=>(a.packet.deadline??a.packet.expires)-(b.packet.deadline??b.packet.expires));
  for(const route of routes) {
   const receiver=members.get(route.via);if(!receiver||!validLink(member.id,receiver.id))continue;
   for(const color of ['GREEN','BLUE']) {
    const pouch=stock(member),own=Math.max(0,operatingTarget(sim,member)-member.energy);
    const available=Math.min(pouch[color],Math.max(0,pouch.GREEN+pouch.BLUE-own),route.packet.amount-route.supplied);
    const entry={request:route.packet.id,origin:route.packet.origin,epoch,created:route.packet.created,
      expires:route.packet.expires,color,amount:0,readyAt:tick};
    const amount=move(member,receiver,entry,available);
    pouch[color]-=amount;route.supplied+=amount;s.committed+=amount;
   }
  }
 }
}
import {creditEnergy} from './energy-accounting.js';
