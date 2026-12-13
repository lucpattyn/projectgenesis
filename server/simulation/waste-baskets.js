import {pantriesEnabled,pantryNetwork} from './food-pantries.js';
import {COLORS,stock,storedTotal,stats as pantryStats} from './pantry-inventory.js';
const add=(object,key,value)=>{object[key]=(object[key]??0)+value;};
const enabled=s=>s.config.bond.organismHarvest.wasteCaptureEnabled&&s.usesAlignedBudgets()&&pantriesEnabled(s)
 &&s.config.bond.foodPantries.adaptiveReuseEnabled;
const counters=s=>(s.wasteBasketStats??={withdrawn:0,captured:0,overflowCaptured:0,deathBodyCaptured:0,deathFoodCaptured:0,
 conversionLoss:0,captureCost:0,contacts:0});

function collect(s,source,available,color,kind) {
 if(!enabled(s)||available<=0)return {withdrawn:0,delivered:0};
 const network=pantryNetwork(s),cells=new Set();
 for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
  const p=s.world.wrapPosition(source.x+dx,source.y+dy);cells.add(`${p.x},${p.y}`);
 }
 if(s.wasteBasketBudget?.tick!==s.simulationTicks)s.wasteBasketBudget={tick:s.simulationTicks,spent:new Map()};
 const spent=s.wasteBasketBudget.spent,p=s.config.bond.organismHarvest;
 const capacity=s.config.organism.foodEnergy*s.config.bond.foodPantries.capacityMealsPerMember;
 let best=null;
 for(const m of network.members.values()){
  if(m===source||!network.distance.has(m.id)||!cells.has(`${m.x},${m.y}`)
   ||m.energy-p.captureCost<s.getBondFundingFloor(m))continue;
  // Sum per-owner expenditures over this actual component: merges cannot reset
  // the same tick's capture budget. No global hunger/food-location query.
  const ids=new Set([m.id]),queue=[m];
  for(let i=0;i<queue.length;i++)for(const n of network.neighbors.get(queue[i].id)??[])if(!ids.has(n.id)){ids.add(n.id);queue.push(n);}
  const used=[...ids].reduce((v,id)=>v+(spent.get(id)??0),0);
  const withdrawn=Math.max(0,Math.min(available,p.maximumWithdrawalPerComponentPerTick-used,
   (capacity-storedTotal(m))/p.efficiency));
  const delivered=withdrawn*p.efficiency;
  if(delivered<=p.captureCost)continue;
  if(!best||delivered>best.delivered)best={m,withdrawn,delivered};
 }
 if(!best)return {withdrawn:0,delivered:0};
 const {m,withdrawn,delivered}=best,c=counters(s),loss=withdrawn-delivered;
 m.energy-=p.captureCost;stock(m)[color]+=delivered;
 spent.set(m.id,(spent.get(m.id)??0)+withdrawn);
 add(m.energyLedger.expenses,'organismCapture',p.captureCost);
 add(s.energyEconomics.expenses,'organismCapture',p.captureCost);
 add(m.energyLedger.allocations,'foodStorage',delivered);add(s.energyEconomics.allocations,'foodStorage',delivered);
 if(kind==='deathFood'){
  // Already-owned pantry stock moves; do not deposit it into the ledger twice.
  pantryStats(s).transferLoss+=loss;add(s.energyEconomics.losses,'pantryTransfer',loss);
 }else{
  pantryStats(s).deposited+=delivered;add(s.energyEconomics.losses,'wasteBasketConversion',loss);
 }
 if(kind==='overflow')pantryStats(s).overflowSaved+=delivered;
 c.withdrawn+=withdrawn;c.captured+=delivered;c[`${kind}Captured`]+=delivered;
 c.conversionLoss+=loss;c.captureCost+=p.captureCost;c.contacts++;
 return {withdrawn,delivered};
}

export function capturePassingOverflow(s,source,result) {
 if(!enabled(s)||!source.alive||!COLORS.includes(result.consumedResource))return;
 const available=Math.max(0,Math.min(result.overflowEnergy??0,result.energyFlow.losses.capacityOverflow??0));
 const {withdrawn}=collect(s,source,available,result.consumedResource,'overflow');
 // The original food income is recorded once. This part of its already-clamped
 // overflow now has another owner, so neither a plume nor a second loss may use it.
 result.overflowEnergy-=withdrawn;result.energyFlow.losses.capacityOverflow-=withdrawn;
 source.energyLedger.losses.capacityOverflow-=withdrawn;
}

export function captureDeathLeftovers(s,source) {
 if(!enabled(s)||source.alive)return;
 for(const color of COLORS){
  const {withdrawn}=collect(s,source,source.foodPantry?.[color]??0,color,'deathFood');
  if(withdrawn)source.foodPantry[color]-=withdrawn;
 }
 // Real remaining body energy only. Dead cargo retains its existing explicit
 // death-loss handling; never duplicate protected in-flight deliveries.
 const {withdrawn}=collect(s,source,Math.max(0,source.energy),'BLUE','deathBody');
 source.energy-=withdrawn;
}

export function wasteBasketSnapshot(s){return {enabled:Boolean(enabled(s)),...(s.wasteBasketStats??{
 withdrawn:0,captured:0,overflowCaptured:0,deathBodyCaptured:0,deathFoodCaptured:0,conversionLoss:0,captureCost:0,contacts:0})};}
