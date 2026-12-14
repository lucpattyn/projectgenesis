// Stored food can be redeemed through an already-paid fast compartment.
// This is an authored local capability, not learned routing or a shared world wallet.
import {DIRECTIONS} from './config.js';
import {stock,operatingTarget,stats as pantryStats,foodMarker} from './pantry-inventory.js';
import {inheritResourcePolicy} from './resource-policy.js';
import {recordSupportExperience,inheritExperienceMemory,experienceChoiceEnabled,chooseExperienceSite,noteExperienceBirth} from './experience-memory.js';
import {recordRunwayBirth} from './reproduction-runway.js';
import {createSeededRandom} from './utils.js';
const add=(object,key,value)=>{object[key]=(object[key]??0)+value;};
const counts=s=>(s.reserveAccessStats??={fed:0,feedingLoss:0,nurseryFood:0,nurseryLoss:0,births:0,
 deniedBudget:0,deniedSite:0,deniedCapacity:0,deniedPopulation:0});
const active=s=>s.usesAlignedBudgets()&&s.config.bond.loopCirculation.enabled&&s.config.bond.foodPantries.enabled
 &&s.config.bond.foodPantries.adaptiveReuseEnabled;
function compartments(s){
 const byId=new Map(s.organisms.filter(m=>m.alive).map(m=>[m.id,m]));
 return (s.loopCirculationPlan??[]).map(loop=>({...loop,members:loop.memberIds.map(id=>byId.get(id))}))
  .filter(loop=>loop.members.every(Boolean)&&loop.members.every((a,i)=>{
   const b=loop.members[(i+1)%loop.members.length],edge=s.bonds.get(s.bondKey(a.id,b.id));
   return edge&&!edge.dormant&&s.areAdjacent(a,b)&&(edge.reserve??0)+1e-9>=s.config.bond.maintenancePerTick;
  }));
}
const bodyCapacity=(s,m)=>s.config.organism.reproductionThreshold*1.8*(m.genomeProfile.powers[3]??1)
 *(s.config.organism.energyCapacityMultiplier??1);
function planFood(s,loop,receiver,need){
 const transfers=[];let left=need;
 const ri=loop.memberIds.indexOf(receiver.id),n=loop.members.length;
 // Each unit belongs to one donor; other receivers see actual debits after commit.
 const donors=loop.members.map((m,i)=>({m,hops:Math.min((i-ri+n)%n,(ri-i+n)%n)}))
  .sort((a,b)=>a.hops-b.hops||a.m.id-b.m.id);
 for(const {m,hops} of donors){
  const efficiency=s.config.bond.loopCirculation.efficiency**hops,pouch=stock(m);
  let available=Math.max(0,pouch.GREEN+pouch.BLUE-(m===receiver?0:Math.max(0,operatingTarget(s,m)-m.energy)));
  for(const color of ['GREEN','BLUE']){
   const gross=Math.min(pouch[color],available,left/efficiency);
   if(gross<=1e-10)continue;
   const delivered=gross*efficiency;transfers.push({m,color,gross,delivered});available-=gross;left-=delivered;
  }
 }
 return {transfers,delivered:need-left,complete:left<1e-8};
}
function commitFood(s,receiver,plan,kind){
 let delivered=0,lost=0;
 for(const t of plan.transfers){
  stock(t.m)[t.color]-=t.gross;creditEnergy(s,receiver,t.delivered);delivered+=t.delivered;lost+=t.gross-t.delivered;
  recordSupportExperience(s,t.m,receiver,t.delivered);
  foodMarker(s,t.m,receiver,t.delivered,t.color,'pantry-release');
 }
 const p=pantryStats(s),c=counts(s);p.memberDelivered+=delivered;p.transferLoss+=lost;
 add(s.energyEconomics.losses,'pantryTransfer',lost);
 if(kind==='feeding'){c.fed+=delivered;c.feedingLoss+=lost;}
 else {c.nurseryFood+=delivered;c.nurseryLoss+=lost;}
}
export function feedFastPantries(s){
 if(!active(s)||!s.config.bond.reserveAccess.fastFeedingEnabled)return;
 for(const loop of compartments(s)){
  const ordered=[...loop.members].sort((a,b)=>a.energy/Math.max(.001,a.lastOperatingExpense??1)
   -b.energy/Math.max(.001,b.lastOperatingExpense??1)||a.id-b.id);
  for(const m of ordered){
   const need=Math.max(0,Math.min(bodyCapacity(s,m),operatingTarget(s,m))-m.energy);
   if(need>1e-9)commitFood(s,m,planFood(s,loop,m,need),'feeding');
  }
 }
}
function localSite(s,parent,loop,occupied){
 const maximum=s.config.bond.adaptiveMorphology.maximumDegree;
 const degree=m=>[...s.bonds.values()].filter(e=>e.firstId===m.id||e.secondId===m.id).length;
 const peerMode=s.config.bond.reserveAccess.peerConnectionsEnabled;
 if(!peerMode&&degree(parent)>=maximum)return null;
 const peers=loop.members.filter(m=>m!==parent&&s.bonds.has(s.bondKey(parent.id,m.id))&&degree(m)<maximum);
 const choices=[],learning=experienceChoiceEnabled(s,parent);
 for(let i=0;i<DIRECTIONS.length;i++){
  const d=DIRECTIONS[(i+s.simulationTicks+parent.id)%DIRECTIONS.length];
  const position=s.world.wrapPosition(parent.x+d.x,parent.y+d.y);
  if(!s.world.isWalkable(position.x,position.y)||occupied.has(`${position.x},${position.y}`))continue;
  if(peerMode){
   const partners=peers.filter(m=>s.areAdjacent(position,m)).slice(0,2);
   if(partners.length===2){if(!learning)return {position,partners};choices.push({position,partners});}
   continue;
  }
  for(const partner of loop.members.filter(m=>m!==parent&&degree(m)<maximum&&s.areAdjacent(position,m))){
   const candidate={position,partners:[parent,partner]};if(!learning)return candidate;choices.push(candidate);
  }
 }
 return chooseExperienceSite(s,parent,choices);
}
export function handleReserveNursery(s){
 if(!active(s)||!s.config.bond.reserveAccess.nurseryEnabled)return;
 const occupied=new Set(s.organisms.filter(m=>m.alive).map(m=>`${m.x},${m.y}`)),c=counts(s);
 const ageEligible=m=>m.age>=s.config.organism.maxAge*.55;
 for(const m of s.organisms)if(ageEligible(m)&&s.lastOrdinaryReproductionParents?.has(m.id))m.reserveNurseryUsed=true;
 const opportunity=s.getReproductionOpportunity().opportunity;
 if(opportunity<=0){c.deniedPopulation++;return;}
 // A reproduction split must never create body energy in this optional layer.
 const fraction=s.config.organism.reproductionCostFactor;if(!(fraction>0&&fraction<=.5))return;
 const support=s.config.guidedStructuralIntelligence?.supportedDevelopment;
 for(const loop of compartments(s)){
  if(support?.enabled&&s.organisms.length>=support.populationCap){c.deniedPopulation++;return;}
  for(const parent of [...loop.members].sort((a,b)=>b.age-a.age||a.id-b.id)){
   if(!ageEligible(parent)||parent.reserveNurseryUsed||!parent.genomeProfile.traits.canCouple)continue;
   const site=localSite(s,parent,loop,occupied);if(!site){c.deniedSite++;continue;}
   if(support?.enabled){
    const group=new Set(s.getBondGroups().find(ids=>ids.includes(parent.id))??[parent.id]);
    const existing=[...s.bonds.values()].filter(e=>group.has(e.firstId)&&group.has(e.secondId)).length;
    if(s.bonds.size+site.partners.length>support.connectionCap
     ||existing+site.partners.length>support.connectionCapPerComponent){c.deniedSite++;continue;}
   }
   const investment=site.partners.length*s.config.bond.initialReserve;
   const edges=[...s.bonds.values()].filter(e=>e.firstId===parent.id||e.secondId===parent.id);
   const halfUpkeep=edges.reduce((v,e)=>v+Math.max(0,s.bondMaintenanceBuffer(e)-(e.reserve??0))/2,0);
   const floor=s.getBondFundingFloor(parent);
   const target=Math.max(s.getReproductionEnergyFloor(parent)*1.2,
    (floor+halfUpkeep+Math.max(investment,4+s.config.bond.buddingReserveInvestment))/fraction)+1e-8;
   if(target>bodyCapacity(s,parent)){c.deniedCapacity++;continue;}
   const need=Math.max(0,target-parent.energy);if(need<1e-6)continue; // Not an extra body-only birth impulse.
   const plan=planFood(s,loop,parent,need);
   if(!plan.complete){c.deniedBudget++;continue;}
   const original=parent.energy;parent.energy+=plan.delivered;
   let affordable;try{affordable=s.canAffordReproduction(parent);}finally{parent.energy=original;}
   if(!affordable){c.deniedBudget++;continue;}
   // Failed nursery attempts must not reroll unrelated food, movement or genome
   // events. Actual births still use ordinary genetic reproduction and its RNG.
   s.reserveNurseryRandom??=createSeededRandom((s.seed^0x39cbe71d)>>>0);
   if(s.reserveNurseryRandom()>opportunity)break;
   // All eligibility and site checks precede the only inventory debit.
   commitFood(s,parent,plan,'nursery');const beforeBirth=parent.energy;
   const child=parent.reproduce(s.nextOrganismId++,site.position,s.config.organism,
    {genomeEngine:s.genomeEngine,brainGenerator:s.brainGenerator,mutationEngine:s.mutationEngine});
   noteExperienceBirth(s,child,site);
   inheritResourcePolicy(s,parent,child);parent.reserveNurseryUsed=true;
   inheritExperienceMemory(s,parent,child);
   child.reserveNurseryBornTick=s.simulationTicks;s.lastOrdinaryReproductionParents?.add(parent.id);
   child.reserveNurseryPeerSuccessor=Boolean(s.config.bond.reserveAccess.peerConnectionsEnabled);
   recordRunwayBirth(s,parent,child);
   const birthLoss=Math.max(0,beforeBirth-parent.energy-child.energy);
   add(s.energyEconomics.losses,'nurseryReproduction',birthLoss);add(parent.energyLedger.losses,'nurseryReproduction',birthLoss);
   child.nodeTrace=Math.min(.2,(parent.nodeTrace??0)*.1);
   child.morphologyPreferences=Object.fromEntries(Object.entries(parent.morphologyPreferences??{}).map(([k,v])=>[k,v*.1]));
   s.organisms.push(child);occupied.add(`${child.x},${child.y}`);s.births++;c.births++;
   s.energyEconomics.allocations.reproduction+=child.energy;
   if(!s.lineageBirthTicks.has(child.lineageId))s.lineageBirthTicks.set(child.lineageId,s.simulationTicks);
   // These fresh physical connections are paid in full, not copied from the old
   // parent's topology or granted another creation reserve by updateBonds.
   if(child.genomeProfile.traits.canCouple){
    parent.energy-=investment;s.recordEnergyAllocation(parent,'structuralSeed',investment);
    s.structuralSeedEnergy+=investment;s.structuralBirths++;
    for(const partner of site.partners){
     s.bonds.set(s.bondKey(partner.id,child.id),{firstId:partner.id,secondId:child.id,strength:.35,
      reserve:s.config.bond.initialReserve,bondTrace:0,componentCommitment:0,topologyTrace:0,dormant:false,inherited:true});
     s.bondsFormed++;
    }
    noteExperienceBirth(s,child,site,site.experienceSelected&&site.partners.some(m=>!site.experienceOriginal.partners.includes(m)));
   }
   s.birthMarkers.push({x:child.x,y:child.y,ttl:10});
   s.reserveNurseryCohort??=[];s.reserveNurseryCohort.push({child,parent,tick:s.simulationTicks});
   if(s.reserveNurseryCohort.length>128)s.reserveNurseryCohort.shift();
   s.bondGroupsCache=null;
   break; // At most one funded renewal per selected non-overlapping loop/tick.
  }
 }
}
export function reserveAccessSnapshot(s){return {...s.config.bond.reserveAccess,...(s.reserveAccessStats??{}),
 cohort:(s.reserveNurseryCohort??[]).map(e=>({childId:e.child.id,parentId:e.parent.id,age:e.child.age,alive:e.child.alive,tick:e.tick}))};}
import {creditEnergy} from './energy-accounting.js';
