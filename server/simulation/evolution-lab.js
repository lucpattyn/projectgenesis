// Behaviour search only: no mutation of energy supply, prices or executable code.
import {validationState} from './lab-validation.js';
import {ecosystemRecipe,applyEcoGenes} from './ecosystem-lab.js';
export const LAB_GENES={reshapeMinimumGain:[0.01,0.3,0.025],edgeFlow:[0.1,2,0.15]};
export function labRecipe(controller) {
 if(controller.ecosystemLab)return ecosystemRecipe(controller,validationState(controller));
 if(controller.validatedLab) {
  const champion=validationState(controller).champion;
  const keys=Object.keys(LAB_GENES),key=keys[Math.floor(controller.random()*keys.length)];
  const [lo,hi,step]=LAB_GENES[key],genes={...champion.labGenes},before=genes[key];
  const explore=controller.random()<.25;
  genes[key]=Number((explore?lo+controller.random()*(hi-lo):Math.max(lo,Math.min(hi,before+(controller.random()<.5?-step:step)))).toFixed(5));
  if(genes[key]===before)genes[key]=Number((before===lo?lo+step:Math.max(lo,before-step)).toFixed(5));
  return {name:`validated-${controller.generation}`,resourceFunded:true,gateDiscovery:true,navigation:true,dormantBonds:true,
   foodGrowthRate:.36,foodAttempts:6,movementCostMultiplier:.9,labGenes:genes,validationParent:structuredClone(champion),
   parentRecipe:champion.name,mutation:{parameter:key,before,after:genes[key]}};
 }
 const history=[...controller.history,...(controller.labArchive??[])].filter(r=>r.recipe?.labGenes);
 const ranked=[...history].sort((a,b)=>b.selectionScore-a.selectionScore);
 const exploratory=!ranked.length||controller.random()<0.25;
 const parent=exploratory?null:ranked[Math.floor(controller.random()*Math.min(3,ranked.length))];
 const genes={...(parent?.recipe.labGenes??{reshapeMinimumGain:.08,edgeFlow:.6})};
 const keys=Object.keys(LAB_GENES),key=keys[Math.floor(controller.random()*keys.length)];
 const [lo,hi,step]=LAB_GENES[key],before=genes[key];
 genes[key]=Number((exploratory?lo+controller.random()*(hi-lo):Math.max(lo,Math.min(hi,before+(controller.random()<.5?-step:step)))).toFixed(5));
 if(genes[key]===before)genes[key]=Number((before===lo?lo+step:Math.max(lo,before-step)).toFixed(5));
 return {name:`lab-${controller.generation}`,resourceFunded:true,gateDiscovery:true,navigation:true,dormantBonds:true,
  foodGrowthRate:.36,foodAttempts:6,movementCostMultiplier:.9,labGenes:genes,
  parentRecipe:parent?.recipe.name??'exploration',mutation:{parameter:key,before,after:genes[key]}};
}
export function applyLabGenes(sim,recipe) {
 if(recipe.ecosystem){applyEcoGenes(sim,recipe.labGenes);return;}
 if(!recipe.labGenes)return;
 for(const [key,value] of Object.entries(recipe.labGenes)) {
  const bounds=LAB_GENES[key];if(!bounds||!Number.isFinite(value)||value<bounds[0]||value>bounds[1])throw Error(`Invalid lab gene ${key}`);
  if(key==='savingsFraction')sim.config.bond.foodPantries[key]=value;
  else sim.config.bond.adaptiveMorphology[key]=value;
 }
}
