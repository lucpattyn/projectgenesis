import assert from 'node:assert/strict';
import {Simulation} from '../server/simulation/simulation.js';
import {accountingSnapshot,operatingDebt,recordOperatingSettlement,creditEnergy,writeOffOperatingDebt} from '../server/simulation/energy-accounting.js';
import {applyMorphologyEnvironment,setMorphologyField} from '../server/simulation/adaptive-morphology.js';
import {prepareLoopCirculation,applyLoopCirculation} from '../server/simulation/loop-circulation.js';
import {captureCheckpoint,decodeCheckpoint,restoreCheckpoint} from '../server/checkpoints.js';
import {ReincarnationController} from '../server/simulation/reincarnation.js';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
function scene(mode='strict') {
 const s=new Simulation();s.stop();s.headlessObservationMode=true;
 s.config.energeticEconomics.accountingMode=mode;
 return {s,m:s.organisms[0]};
}
function bill(s,m,opening=.1,cost=.6) {
 m.energy=opening-cost;
 const r={energyFlow:{income:{food:0,gateWork:0},expenses:{movement:cost},losses:{capacityOverflow:0}}};
 m.finishAct(r,{...s.config.organism,strictEnergyAccounting:s.config.energeticEconomics.accountingMode==='strict'});
 recordOperatingSettlement(s,r);s.recordEnergyFlow(m,r.energyFlow);return r;
}
{
 const {s,m}=scene();bill(s,m);close(m.energy,0);close(operatingDebt(m),.5);
 creditEnergy(s,m,.8);close(m.energy,.3);close(operatingDebt(m),0);
 close(s.energyEconomics.expenses.movement,.6);close(m.energyLedger.expenses.movement,.6);
 close(accountingSnapshot(s).reconciliationError,0);
 const legacy=scene('legacy');bill(legacy.s,legacy.m);creditEnergy(legacy.s,legacy.m,.8);close(legacy.m.energy,.8);
}
{
 const {s,m}=scene();bill(s,m);creditEnergy(s,m,.2);close(m.energy,0);close(operatingDebt(m),.3);
 m.alive=false;writeOffOperatingDebt(s,m);close(accountingSnapshot(s).unpaidAtDeath,.3);
 close(s.energyEconomics.expenses.movement,.3);close(accountingSnapshot(s).reconciliationError,0);
}
{
 const {s,m}=scene();bill(s,m);
 s.config.bond.adaptiveMorphology.enabled=true;
 s.morphologyStats={fieldIncome:0,dangerCost:0};
 setMorphologyField(s,[[1,1],[1,1]],[[0,0],[0,0]],'accounting-test',false);s.morphologyStock=[[.8,.8],[.8,.8]];
 s.config.bond.adaptiveMorphology.maximumFieldHarvest=.8;
 s.config.bond.adaptiveMorphology.fieldHarvestRoutingEnabled=false;
 applyMorphologyEnvironment(s,m);close(m.energy,.3);close(s.energyEconomics.income.environmentField,.8);
 close(accountingSnapshot(s).reconciliationError,0);
}
{
 const {s,m}=scene();s.getStrongestFacetForMember=()=>({key:'test',strength:1});
 s.getReproductionEnergyFloor=()=>10;s.config.facet.harvestBonusFraction=.16;
 m.energy=20;const capital=s.applyFacetHarvestAdvantage(m,20);
 close(capital,3.2);close(m.energy+s.facetReserves.get('test'),20);
 close(accountingSnapshot(s).capitalFunded,accountingSnapshot(s).capitalDebited);
 m.energy=10;close(s.applyFacetHarvestAdvantage(m,20),0);
 bill(s,m);close(s.applyFacetHarvestAdvantage(m,20),0);close(operatingDebt(m),.5);
}
{
 const {s,m:a}=scene();s.organisms=s.organisms.slice(0,3);const [,b,c]=s.organisms;s.bonds.clear();
 Object.assign(s.config.bond.adaptiveMorphology,{enabled:true,alignedBudgetsEnabled:true});
 Object.assign(s.config.bond.loopCirculation,{enabled:true,efficiency:.98});
 for(const [m,x,y,energy] of [[a,10,10,90],[b,12,10,0],[c,11,12,0]])Object.assign(m,{x,y,energy,brainExecution:{effectors:{bind:.6}}});
 bill(s,b);for(const [x,y] of [[a,b],[b,c],[c,a]])s.bonds.set(s.bondKey(x.id,y.id),{firstId:x.id,secondId:y.id,reserve:3,strength:1});
 prepareLoopCirculation(s);applyLoopCirculation(s);
 close(operatingDebt(b),0);close(s.organisms.reduce((v,m)=>v+m.energy,0)+s.loopCirculationStats.loss+.5,90);
 close(accountingSnapshot(s).reconciliationError,0);
}
{
 const {s,m}=scene();bill(s,m);const controller=new ReincarnationController();
 const state=decodeCheckpoint(captureCheckpoint(s,controller,'fixture'),'fixture');
 const restored=scene();restoreCheckpoint(restored.s,new ReincarnationController(),state);
 creditEnergy(s,m,.8);creditEnergy(restored.s,restored.s.organisms[0],.8);
 close(restored.s.organisms[0].energy,m.energy);
 assert.deepEqual(accountingSnapshot(restored.s),accountingSnapshot(s));
}
console.log('Strict accounting: late income, unpaid mortality, real field receipts, funded capital, lossy loops and checkpoint debt passed.');
process.exit(0);
