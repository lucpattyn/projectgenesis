import assert from 'node:assert/strict';
import {Simulation} from '../server/simulation/simulation.js';
import {runJob} from '../server/experiments/batch-job.mjs';
import {storeHarvest} from '../server/simulation/food-pantries.js';
function act(partial,{move=0,blocked=false,cost=1,energy=187,room=0,resource='GREEN'}={}){
 const s=new Simulation();s.stop();const m=s.organisms[0];
 Object.assign(m,{x:10,y:10,energy});s.config.organism.moveCost=cost;
 s.config.ecology.partialHarvesting.enabled=partial;
 const tile=s.world.getTile(10,10);Object.assign(tile,{type:'FOOD',resource,foodEnergy:1,foodOrigin:null});
 const result=m.act({world:s.world,occupiedKeys:new Set(blocked?['11,10','9,10','10,9','10,11']:[]),
  config:s.config.organism,ecologyConfig:s.config.ecology,signalConfig:s.config.signal,
  environmentMemoryConfig:{enabled:false},coupled:false,harvestStorageRoom:room,
  brainExecutor:{execute:()=>({effectors:{move,consume:1,signal:0,bind:0,reproduce:0},
   directional:{N:0,E:1,S:0,W:0},persistentState:0})}});
 return {s,m,result,tile};
}
const old=act(false),partial=act(true);
assert.ok(old.result.energyFlow.losses.capacityOverflow>10);
assert.equal(partial.result.energyFlow.losses.capacityOverflow,0);
assert.ok(partial.tile.foodEnergy>0&&partial.tile.foodEnergy<1);
assert.ok(Math.abs(partial.result.consumedEnergy+partial.tile.foodEnergy*20-20)<1e-8,'consumed plus unharvested energy equals original meal');
assert.ok(Math.abs(old.m.energy-partial.m.energy)<1e-8,'preventing waste does not give a full body extra energy');
const stored=act(true,{room:10});
Object.assign(stored.s.config.bond.adaptiveMorphology,{enabled:true});
Object.assign(stored.s.config.bond.foodPantries,{enabled:true,adaptiveReuseEnabled:true});
stored.s.organisms=stored.s.organisms.slice(0,3);stored.s.bonds.clear();
const [a,b,c]=stored.s.organisms;Object.assign(b,{x:12,y:10});Object.assign(c,{x:11,y:12});
for(const [x,y]of [[a,b],[b,c],[c,a]])stored.s.bonds.set(stored.s.bondKey(x.id,y.id),{firstId:x.id,secondId:y.id,reserve:10});
storeHarvest(stored.s,a,stored.result);
const pantry=Object.values(a.foodPantry).reduce((x,y)=>x+y,0),expense=Object.values(stored.result.energyFlow.expenses).reduce((x,y)=>x+y,0);
assert.ok(Math.abs(pantry-10)<1e-8,'partial harvest may fill real own pantry capacity, not just body headroom');
assert.ok(stored.tile.foodEnergy>0,'unbankable food stays on the tile');
assert.ok(Math.abs(stored.result.energyFlow.losses.capacityOverflow)<1e-8);
assert.ok(Math.abs(a.energy+pantry+stored.tile.foodEnergy*20-(187+20-expense))<1e-8,'body + pouch + remaining food conserve the original meal after actual expenses');
const blocked=act(false,{move:1,blocked:true,energy:100});
assert.equal(blocked.m.x,10);assert.equal(blocked.m.y,10);
assert.equal(blocked.result.energyFlow.expenses.movement,1,'legacy billing charges a full attempt even with no displacement');
assert.equal(blocked.result.energyFlow.expenses.idle,.15);
const reduced=act(false,{move:1,blocked:true,cost:.85,energy:100});
assert.equal(reduced.result.energyFlow.expenses.movement,.85);
assert.equal(reduced.result.energyFlow.expenses.maintenance,blocked.result.energyFlow.expenses.maintenance);
assert.equal(reduced.result.energyFlow.expenses.perception,blocked.result.energyFlow.expenses.perception);
const replay=runJob({seed:713301,ticks:30,cycleTicks:20,sampleEvery:10,profile:'adaptive-foraging',
 overrides:{'organism.moveCost':.85,'ecology.partialHarvesting.enabled':true}}).outcome;
assert.equal(replay.finalConfig.organism.moveCost,.85,'cost override survives reincarnation');
assert.equal(replay.finalConfig.ecology.partialHarvesting.enabled,true);
assert.ok(Math.abs(Object.values(replay.expenseByKind).reduce((a,b)=>a+b,0)-replay.operatingExpense)<1e-6);
assert.ok(Math.abs(Object.values(replay.lossesByKind).reduce((a,b)=>a+b,0)-replay.energyLoss)<1e-6);
const budget=new Simulation();budget.stop();
const originalCapacity=budget.getReproductionOpportunity().carryingCapacity;
budget.config.ecology.reproductionFoodUnitsPerOrganism=3;
assert.equal(originalCapacity,294);assert.equal(budget.getReproductionOpportunity().carryingCapacity,245);
assert.ok(budget.getReproductionOpportunity().opportunity>0,'modest provisioning margin is not a reproduction ban');
assert.equal(budget.config.organism.maxAge,750);assert.equal(budget.config.organism.foodEnergy,20);
assert.equal(act(false,{energy:100,resource:'GREEN'}).result.consumedEnergy,20);
assert.equal(act(false,{energy:100,resource:'RED'}).result.consumedEnergy,7);
const pressure=budget.getReproductionOpportunity();
for(const row of budget.world.tiles)for(const tile of row)if(tile.type==='FOOD')tile.resource='RED';
assert.deepEqual(budget.getReproductionOpportunity(),pressure,'legacy food-pressure units do not distinguish color calories');
console.log('Energy audit fixtures: blocked attempt + idle billing, bounded 15% cost change, partial-harvest mass preservation and unchanged full-body energy passed.');
process.exit(0);
