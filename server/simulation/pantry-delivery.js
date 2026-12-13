// Optional scheduling only: no new energy, remote wallet or extra transport.
import {stock,operatingTarget,stats} from './pantry-inventory.js';

export function validateDelivery(sim) {
 const p=sim.config.bond.foodPantries;
 if(!['legacy','urgent'].includes(p.deliveryPolicy??'legacy'))throw new Error('Unknown pantry delivery policy');
 if(p.deliveryPolicy==='urgent'&&!p.adaptiveReuseEnabled)throw new Error('Urgent delivery requires pantry reuse');
}

export const runway=member=>member.lastOperatingExpense>0?member.energy/member.lastOperatingExpense:Infinity;
export function deliveryOrder(sim,members) {
 if(sim.config.bond.foodPantries.deliveryPolicy!=='urgent')return members;
 // A hungry direct neighbour competes on its own observable buffer, not ID.
 // Owners still eat their own stock before accepting another donor's stock.
 return [...members].sort((a,b)=>{
  const needA=a.energy<operatingTarget(sim,a),needB=b.energy<operatingTarget(sim,b);
  return Number(needB)-Number(needA)||(needA?(runway(a)-runway(b)||a.id-b.id):0);
 });
}

// Read-only observer, never consulted by an actor. Reachability is NOT a
// promise that food can arrive before death or that every store is surplus.
export function auditDelivery(sim,{members,neighbors}) {
 if(!sim.config.bond.foodPantries.deliveryAuditEnabled)return;
 const s=stats(sim),seen=new Set();
 for(const member of members.values()) {
  if(seen.has(member.id))continue;
  const component=[member];seen.add(member.id);
  for(let i=0;i<component.length;i++)for(const next of neighbors.get(component[i].id)??[])
   if(!seen.has(next.id)){seen.add(next.id);component.push(next);}
  const usable=m=>Math.max(0,stock(m).GREEN+stock(m).BLUE-Math.max(0,operatingTarget(sim,m)-m.energy));
  const surplus=component.reduce((v,m)=>v+usable(m),0);
  for(const m of component)if(m.energy<Math.max(0,m.lastOperatingExpense??0)) {
   s.deliveryCriticalTicks=(s.deliveryCriticalTicks??0)+1;
   if(surplus>1e-9)s.deliveryCriticalWithReachableStock=(s.deliveryCriticalWithReachableStock??0)+1;
   if((neighbors.get(m.id)??[]).some(n=>usable(n)>1e-9))
    s.deliveryCriticalWithAdjacentStock=(s.deliveryCriticalWithAdjacentStock??0)+1;
  }
 }
}
