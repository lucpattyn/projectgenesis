export const HABITATS={
 patches:{growth:.36,attempts:6,budget:4,capacity:12,gates:7,patches:true},
 corridors:{growth:.28,attempts:5,budget:3,capacity:10,gates:5,patches:false},
 hazards:{growth:.42,attempts:7,budget:4,capacity:8,gates:9,patches:false}
};
// Config paths, bounds and baseline: never executable instructions or free energy.
export const ECO_GENES={
 reshapeMinimumGain:['bond.adaptiveMorphology.reshapeMinimumGain',.003,.2,.02],
 edgeFlow:['bond.adaptiveMorphology.edgeFlow',.1,2,.6],
 maximumDegree:['bond.adaptiveMorphology.maximumDegree',2,6,4,'integer'],
 closureBias:['bond.loopCirculation.closureBias',0,.6,.15],
 transferPerTick:['bond.foodPantries.transferPerTick',.25,2,.5],
 fieldHarvestRoutingEnabled:['bond.adaptiveMorphology.fieldHarvestRoutingEnabled',0,1,true,'boolean'],
 learningEnabled:['bond.adaptiveMorphology.learningEnabled',0,1,true,'boolean'],
 stockSensingWeight:['bond.adaptiveMorphology.stockSensingWeight',0,2,.4]
};
export const baselineEcoGenes=()=>Object.fromEntries(Object.entries(ECO_GENES).map(([key,s])=>[key,s[3]]));
export function checkEcoGenes(genes) {
 if(!genes||typeof genes!=='object'||Array.isArray(genes))throw Error('Expected genes object');
 for(const [key,v]of Object.entries(genes)) {
  if(!Object.hasOwn(ECO_GENES,key))throw Error(`Unknown gene ${key}`);const s=ECO_GENES[key];
  if(s[4]==='boolean'?typeof v!=='boolean':!Number.isFinite(v)||v<s[1]||v>s[2]||(s[4]==='integer'&&!Number.isInteger(v)))throw Error(`Invalid gene ${key}`);
 }
 return genes;
}
export function applyEcoGenes(sim,genes) {
 const full={...baselineEcoGenes(),...checkEcoGenes(genes)};
 for(const [key,v]of Object.entries(full)) {
  const path=ECO_GENES[key][0].split('.');let target=sim.config;
  for(const k of path.slice(0,-1))target=target[k];target[path.at(-1)]=v;
 }
}
export function ecosystemRecipe(c,state) {
 const daily=c.pendingDailyProposal;
 const habitat=daily?.habitat??Object.keys(HABITATS)[c.generation%3],world=HABITATS[habitat];
 state.habitats??={};
 const slot=state.habitats[habitat]??={champion:{name:`reference-${habitat}`,labGenes:baselineEcoGenes()}};
 const parent=slot.champion,genes={...baselineEcoGenes(),...parent.labGenes};
 const keys=Object.keys(ECO_GENES),changes=[];
 // Rotate the starting axis and perturb three distinct genes, not the same two knobs.
 const offset=c.generation%keys.length;
 for(let i=0;i<3;i++) {
  const key=keys[(offset+i*3)%keys.length],s=ECO_GENES[key],before=genes[key];
  let after=s[4]==='boolean'?!before:s[4]==='integer'?s[1]+Math.floor(c.random()*(s[2]-s[1]+1)):
   Number((s[1]+c.random()*(s[2]-s[1])).toFixed(5));
  if(after===before)after=s[4]==='integer'?(before===s[2]?s[1]:before+1):s[4]==='boolean'?!before:(before===s[1]?s[2]:s[1]);
  genes[key]=after;changes.push({parameter:key,before,after});
 }
 if(daily) {
  Object.assign(genes,checkEcoGenes(daily.genes));c.lastDailyProposal=daily;c.pendingDailyProposal=null;c.dailyReviewStatus=`applied ${daily.id}; awaiting matched validation`;
 }
 const actual=Object.entries(genes).filter(([key,v])=>v!==parent.labGenes[key]).map(([parameter,after])=>({parameter,before:parent.labGenes[parameter],after}));
 return {name:`eco-${c.generation}-${habitat}`,ecosystem:true,habitat,resourceFunded:true,gateDiscovery:true,navigation:true,dormantBonds:true,
  foodGrowthRate:world.growth,foodAttempts:world.attempts,movementCostMultiplier:.9,labGenes:genes,
  validationParent:structuredClone(parent),parentRecipe:parent.name,mutations:actual,mutation:actual[0]??null,dailyProposalId:daily?.id??null};
}
export function applyHabitat(sim,recipe,afterReset=false) {
 if(!recipe.ecosystem)return;
 const h=HABITATS[recipe.habitat];if(!h)throw Error('Unknown habitat');
 if(!afterReset) {
  Object.assign(sim.config.bond.adaptiveMorphology,{resourcePatchesEnabled:h.patches,fieldBudgetPerTick:h.budget,cellCapacity:h.capacity});
  sim.config.collectiveWork.gateCount=h.gates;return;
 }
 sim.resourcePatchState=null;
 if(h.patches){sim.morphologyField=null;sim.morphologyStock=undefined;return;}
 const reward=Array.from({length:16},(_,y)=>Array.from({length:16},(_,x)=>recipe.habitat==='corridors'
  ? .05+.95*Math.max(Math.exp(-((y-4)**2)/2),Math.exp(-((y-11)**2)/2))
  : .05+.95*Math.exp(-((x-11)**2+(y-5)**2)/35)));
 const danger=reward.map((row,y)=>row.map((_,x)=>recipe.habitat==='hazards'&&x>6&&x<10&&y>3&&y<13?.35:0));
 sim.morphologyField={size:16,reward,danger,source:`experiment: ${recipe.habitat}`,automatic:false};
 sim.morphologyStock=reward.map(row=>row.map(()=>0));
}
export function validateProposal(p) {
 if(!p||typeof p.id!=='string'||!/^[\w-]{1,64}$/.test(p.id)||!Object.hasOwn(HABITATS,p.habitat)||typeof p.hypothesis!=='string'||p.hypothesis.trim().length<8||p.hypothesis.length>1200)throw Error('Invalid daily proposal');
 if(!Object.keys(checkEcoGenes(p.genes)).length)throw Error('Empty proposal');
 return {id:p.id,habitat:p.habitat,genes:{...p.genes},hypothesis:p.hypothesis};
}
