import {createSeededRandom} from './utils.js';
const MODES=['off','fixed','evolved','resampled','inherit-only'];
export function validateResourcePolicy(sim) {
 const p=sim.config.bond.resourcePolicy;
 if(!p||!MODES.includes(p.mode))throw new Error('Invalid resource policy mode');
 if(![p.minimum,p.maximum,p.mutationRate,p.mutationStep].every(Number.isFinite)
  ||!(p.minimum>=0&&p.maximum<=1&&p.minimum<=p.maximum&&p.mutationRate>=0&&p.mutationRate<=1&&p.mutationStep>=0))
  throw new Error('Invalid resource policy bounds');
 if(p.mode!=='off'&&(!sim.config.bond.foodPantries.enabled||!sim.config.bond.foodPantries.reliableReservesEnabled
  ||!sim.config.bond.foodPantries.adaptiveReuseEnabled))throw new Error('Resource policy requires reliable pantry saving');
 if(p.mode==='fixed'&&(sim.config.bond.foodPantries.savingsFraction<p.minimum||sim.config.bond.foodPantries.savingsFraction>p.maximum))
  throw new Error('Fixed saving fraction is outside policy bounds');
}
const active=sim=>(sim.config.bond.resourcePolicy?.mode??'off')!=='off';
function random(sim) {
 sim.resourcePolicyRandom??=createSeededRandom((sim.seed^0x6f51a3c9)>>>0);
 return sim.resourcePolicyRandom();
}
function count(sim,key){sim.resourcePolicyStats??={founders:0,inherited:0,resampled:0,mutationAttempts:0,mutations:0,cycleDescendants:0};sim.resourcePolicyStats[key]++;}
function founder(sim,member) {
 const p=sim.config.bond.resourcePolicy,u=random(sim);
 member.resourcePolicy={saving:p.mode==='fixed'?sim.config.bond.foodPantries.savingsFraction:p.minimum+u*(p.maximum-p.minimum),
  origin:'founder',generation:0,parentSaving:null,mutated:false};count(sim,'founders');
}
export function prepareResourcePolicies(sim) {
 if(!active(sim))return;validateResourcePolicy(sim);
 for(const member of sim.organisms)if(!member.resourcePolicy)founder(sim,member);
}
export function inheritResourcePolicy(sim,parent,child,origin='birth') {
 if(!active(sim))return;validateResourcePolicy(sim);
 if(!parent.resourcePolicy)founder(sim,parent);
 const p=sim.config.bond.resourcePolicy;
 // Equal independent-RNG draw count in all active control modes. The ordinary
 // organism/world RNG stream and its prime-genome mutation remain untouched.
 const resample=random(sim),mutate=random(sim),noise=random(sim);
 const changed=p.mode==='evolved'&&mutate<p.mutationRate;
 let saving=p.mode==='fixed'?sim.config.bond.foodPantries.savingsFraction
  :p.mode==='resampled'?p.minimum+resample*(p.maximum-p.minimum)
  :parent.resourcePolicy.saving+(changed?(noise*2-1)*p.mutationStep:0);
 saving=Math.max(p.minimum,Math.min(p.maximum,saving));
 const effective=changed&&saving!==parent.resourcePolicy.saving;
 child.resourcePolicy={saving,origin,generation:parent.resourcePolicy.generation+1,
  parentSaving:parent.resourcePolicy.saving,mutated:effective};
 count(sim,p.mode==='resampled'?'resampled':'inherited');if(changed)count(sim,'mutationAttempts');if(effective)count(sim,'mutations');
 if(origin==='cycle')count(sim,'cycleDescendants');
}
export function savingsFraction(sim,member) {
 if(!active(sim))return sim.config.bond.foodPantries.savingsFraction;
 if(!member.resourcePolicy)founder(sim,member);
 return member.resourcePolicy.saving;
}
export function resetResourcePolicies(sim) {
 if(!active(sim)&&sim.resourcePolicyRandom===undefined)return;
 sim.resourcePolicyRandom=null;sim.resourcePolicyStats=null;
}
export function resourcePolicySnapshot(sim) {
 const values=(sim.organisms??[]).filter(m=>m.alive&&m.resourcePolicy).map(m=>m.resourcePolicy.saving);
 return {...sim.config.bond.resourcePolicy,...sim.resourcePolicyStats,count:values.length,
  mean:values.length?values.reduce((a,b)=>a+b,0)/values.length:null,
  min:values.length?Math.min(...values):null,max:values.length?Math.max(...values):null};
}
