// Shared ownership/accounting helpers; cargo remains real food owned by a node.
export const COLORS=['GREEN','BLUE','RED'];
export const stock=member=>(member.foodPantry??={GREEN:0,BLUE:0,RED:0});
export const total=values=>COLORS.reduce((sum,color)=>sum+(values?.[color]??0),0);
export const cargoTotal=member=>(member.messageCargo??[]).reduce((sum,item)=>sum+item.amount,0);
export const storedTotal=member=>total(member.foodPantry)+cargoTotal(member);
export const stats=sim=>(sim.pantryStats??={deposited:0,overflowSaved:0,surplusSaved:0,memberDelivered:0,bondDelivered:0,lateBondDelivered:0,spoiled:0,transferLoss:0,deathLost:0,routed:0,demandRouted:0,routingTransfers:0,anticipatoryDelivered:0,foodBondRescues:0});
export function loss(sim,key,amount){sim.energyEconomics.losses[key]=(sim.energyEconomics.losses[key]??0)+amount;}
export function operatingTarget(sim,member) {
 const immediate=Math.min(sim.config.bond.supportThreshold,2*Math.max(0,member.lastOperatingExpense??0));
 return sim.config.bond.foodPantries.adaptiveReuseEnabled&&(member.pantryEnergyTrend??0)<-1e-9
  ?Math.max(immediate,sim.config.bond.supportThreshold):immediate;
}
export function foodMarker(sim,from,to,amount,color,kind) {
 if(sim.headlessObservationMode||amount<=.01||(sim.pantryMarkersThisTick??0)>=8)return;
 sim.pantryMarkersThisTick=(sim.pantryMarkersThisTick??0)+1;
 sim.energyTransfers.push({fromId:from.id,toId:to.id,amount,resource:color,kind,ttl:6});
}
export const messagingMode=sim=>sim.config.bond.localMessaging?.mode??'reference';
export const localPantryMode=sim=>messagingMode(sim)!=='reference';
export function remainingBandwidth(sim,member) {
 return Math.max(0,sim.config.bond.foodPantries.transferPerTick-(sim.pantryOutboundThisTick?.get(member.id)??0));
}
export function spendBandwidth(sim,member,amount) {
 sim.pantryOutboundThisTick??=new Map();
 sim.pantryOutboundThisTick.set(member.id,(sim.pantryOutboundThisTick.get(member.id)??0)+amount);
}
