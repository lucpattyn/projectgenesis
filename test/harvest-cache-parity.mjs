import assert from 'node:assert/strict';
// Historical cache experiment fixture. The cache was later removed because
// its full replay showed no CPU gain; current capture semantics still agree.
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {Simulation} from '../server/simulation/simulation.js';
const reference=process.argv[2];if(!reference)throw Error('Frozen pre-cache source required');
const {Simulation:Original}=await import(pathToFileURL(resolve(reference,'server/simulation/simulation.js')));
function fixture(Type,dying){
 const s=new Type();s.stop();s.headlessObservationMode=true;s.organisms=s.organisms.slice(0,6);s.bonds.clear();
 Object.assign(s.config.bond.adaptiveMorphology,{enabled:true,alignedBudgetsEnabled:true,fieldBudgetPerTick:0,resourcePatchesEnabled:false});
 Object.assign(s.config.bond.foodPantries,{enabled:true,adaptiveReuseEnabled:true,reliableReservesEnabled:true});
 s.config.ecology.partialHarvesting.enabled=true;
 s.morphologyField={size:2,reward:[[0,0],[0,0]],danger:[[0,0],[0,0]],source:'cache-parity',automatic:false};s.morphologyStock=[[0,0],[0,0]];
 const positions=[[10,10],[12,10],[11,12],[20,20],[22,20],[21,22]];
 for(const [i,m]of s.organisms.entries()){
  Object.assign(m,{x:positions[i][0],y:positions[i][1],energy:187,age:dying&&i===0?s.config.organism.maxAge-1:0,foodPantry:{GREEN:0,BLUE:0,RED:0}});
  Object.assign(s.world.getTile(m.x,m.y),{type:'FOOD',resource:'GREEN',foodEnergy:1});
 }
 for(const [a,b]of [[0,1],[1,2],[2,0],[3,4],[4,5],[5,3]])s.bonds.set(s.bondKey(s.organisms[a].id,s.organisms[b].id),
  {firstId:s.organisms[a].id,secondId:s.organisms[b].id,reserve:10,strength:1});
 const execute=s.brainExecutor.execute.bind(s.brainExecutor);
 s.brainExecutor={execute:(...args)=>{const r=execute(...args);Object.assign(r.effectors,{move:0,consume:1,reproduce:0,signal:0,bind:1});return r;}};
 return s;
}
for(const dying of [false,true]){
 const old=fixture(Original,dying),cached=fixture(Simulation,dying);
 for(let tick=0;tick<30;tick++){
  old.step();cached.step();
  assert.deepEqual(JSON.parse(JSON.stringify(cached.getSnapshot())),JSON.parse(JSON.stringify(old.getSnapshot())),`capture-cache trajectory, death=${dying}, tick=${tick}`);
  assert.equal(cached.random.getState(),old.random.getState());
 }
}
console.log('Capture semantics match frozen source every tick with active partial harvest, stored food, separate chambers and an in-loop age death; RNG unchanged.');
process.exit(0);
