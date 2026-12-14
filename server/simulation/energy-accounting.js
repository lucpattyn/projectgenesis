// Strict mode keeps unpaid actor costs visible until same-tick receipts settle
// them. Debt is not energy, cannot fund reserves, and cannot survive mortality.
export const strictAccounting = sim => sim.config.energeticEconomics?.accountingMode === 'strict';
export function validateAccounting(sim) {
  if(!['legacy','strict'].includes(sim.config.energeticEconomics?.accountingMode))throw new Error('Invalid energy accounting mode');
}
export const operatingDebt = member => Object.values(member.operatingDebtByKind ?? {}).reduce((a,b)=>a+b,0);
const add = (map,key,value) => { map[key]=(map[key]??0)+value; };
export function accountingStats(sim) {
  return sim.energyAccounting ??= {requested:0,paidImmediately:0,paidDeferred:0,unpaidAtDeath:0,
    capitalFunded:0,capitalDebited:0};
}
export function deferUnpaidOperating(member,result) {
  const requested={...result.energyFlow.expenses};
  const total=Object.values(requested).reduce((a,b)=>a+b,0);
  const unpaid=Math.min(total,Math.max(0,-member.energy));
  member.operatingDebtByKind ??= {};
  for(const [key,value] of Object.entries(requested)) {
    const debt=total>0?unpaid*value/total:0;
    add(member.operatingDebtByKind,key,debt);
    result.energyFlow.expenses[key]=value-debt;
  }
  result.operatingSettlement={requested:total,paidImmediately:total-unpaid};
}
export function recordOperatingSettlement(sim,result) {
  if(!strictAccounting(sim)||!result.operatingSettlement)return;
  const s=accountingStats(sim);
  s.requested+=result.operatingSettlement.requested;
  s.paidImmediately+=result.operatingSettlement.paidImmediately;
}
export function settleOperatingDebt(sim,member) {
  if(!strictAccounting(sim))return 0;
  const debt=operatingDebt(member),paid=Math.min(Math.max(0,member.energy),debt);
  if(paid<=0)return 0;
  member.energy-=paid;
  const expenses={};
  for(const [key,value] of Object.entries(member.operatingDebtByKind)) {
    const amount=paid*value/debt;
    member.operatingDebtByKind[key]=Math.max(0,value-amount);
    add(member.energyLedger.expenses,key,amount);
    add(sim.energyEconomics.expenses,key,amount);
    expenses[key]=amount;
  }
  accountingStats(sim).paidDeferred+=paid;
  const flow={income:{},expenses,losses:{capacityOverflow:0}};
  sim.recordGateFieldCycleFlow?.(member,flow);
  sim.recordComponentEpisodeMigrationFlow?.(member,flow);
  sim.recordComponentEpisodePhaseFlow?.(member,{energyFlow:flow,operatingSettlementOnly:true});
  return paid;
}
export function creditEnergy(sim,member,amount) {
  member.energy+=amount;
  settleOperatingDebt(sim,member);
}
export function writeOffOperatingDebt(sim,member) {
  if(!strictAccounting(sim))return;
  settleOperatingDebt(sim,member);
  accountingStats(sim).unpaidAtDeath+=operatingDebt(member);
  member.operatingDebtByKind={};
}
export function accountingSnapshot(sim) {
  if(!strictAccounting(sim))return {mode:'legacy'};
  const s=accountingStats(sim),outstanding=sim.organisms.reduce((sum,m)=>sum+operatingDebt(m),0);
  return {mode:'strict',...s,outstanding,
    reconciliationError:s.requested-s.paidImmediately-s.paidDeferred-s.unpaidAtDeath-outstanding};
}
