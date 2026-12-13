// Four bounded coefficients predict a local partner's delayed availability.
// No shape templates, remote-health oracle, free reserve or immortal connection.
import {createSeededRandom} from './utils.js';
const DIM=4,MAX_PENDING=8,DELAY=32;
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const active=s=>(s.config.bond.experienceMemory?.mode??'off')!=='off';
const policy=s=>s.config.bond.experienceMemory;
const model=m=>(m.experienceMemory??={weights:[0,0,0,0],confidence:0,localSamples:0,mean:.5,pending:[],lastShareTick:-Infinity});
const stats=s=>(s.experienceStats??={admitted:0,feedback:0,observedPositive:0,observedNegative:0,
 squaredError:0,meanSquaredError:0,recordCost:0,inheritCost:0,sharingCost:0,inherited:0,shared:0,
 choices:0,biasedChoices:0,committedBirths:0,unaffordable:0,abandonedDeath:0,permuted:0,singletonControls:0,ordinaryAdmitted:0});
const operating=s=>m=>Math.min(s.config.bond.supportThreshold,2*Math.max(0,m.lastOperatingExpense??0));
function pay(s,m,fee,kind){
 if(!(fee>=0&&Number.isFinite(fee)))throw new Error('Invalid experience fee');
 if(m.energy-fee<Math.max(s.getBondFundingFloor(m),operating(s)(m))){stats(s).unaffordable++;return false;}
 m.energy-=fee;m.energyLedger.expenses.memory=(m.energyLedger.expenses.memory??0)+fee;
 s.energyEconomics.expenses.memory=(s.energyEconomics.expenses.memory??0)+fee;stats(s)[kind]+=fee;return true;
}
export function validateExperienceMemory(s){
 const p=policy(s);if(!p||!['off','observe','learn','permuted','random'].includes(p.mode))throw new Error('Invalid experience mode');
 if(!['none','parent','scrambled'].includes(p.inheritance))throw new Error('Invalid experience inheritance');
 if(typeof p.sharing!=='boolean')throw new Error('Invalid experience sharing');
 if(typeof p.ordinarySupportEnabled!=='boolean')throw new Error('Invalid ordinary support memory');
 for(const [key,min,max] of [['decay',.9,1],['learningRate',.001,1],['maximumBias',0,.5],['inheritanceFraction',0,.5],['sharingFraction',0,.25],['eventCost',.00001,1]])
  if(!Number.isFinite(p[key])||p[key]<min||p[key]>max)throw new Error(`Invalid experience ${key}`);
 if(active(s)&&!s.config.bond.adaptiveMorphology.enabled)throw new Error('Experience memory requires adaptive morphology');
}
export function experienceFeatures(s,actor,partner,energy=partner.energy){
 const edge=s.bonds.get(s.bondKey(actor.id,partner.id));
 return [1,clamp(1-partner.age/Math.max(1,s.config.organism.maxAge)),
  clamp((energy-operating(s)(partner))/Math.max(1,s.config.bond.supportThreshold),-1,1),clamp(edge?.experienceTrace??0)];
}
const predict=(memory,x)=>clamp(.5+memory.weights.reduce((v,w,i)=>v+w*x[i],0));

function share(s,teacher,receiver){
 const p=policy(s),a=model(teacher);
 if(!p.sharing||p.sharingFraction===0||a.localSamples<2||a.confidence<.1||s.simulationTicks-a.lastShareTick<DELAY)return;
 if(!pay(s,teacher,p.eventCost,'sharingCost'))return;
 const b=model(receiver),fraction=p.sharingFraction*a.confidence/(1+b.localSamples);
 for(let i=0;i<DIM;i++)b.weights[i]=clamp(b.weights[i]*(1-fraction)+a.weights[i]*fraction,-1,1);
 b.confidence=Math.max(b.confidence,a.confidence*p.sharingFraction);
 a.lastShareTick=s.simulationTicks;stats(s).shared++;
 // Hearsay never increments localSamples, hence cannot become teaching authority.
}
export function recordSupportExperience(s,donor,receiver,delivered,kind='support'){
 if(!active(s)||donor===receiver||!donor.alive||!receiver.alive)return;
 if(kind==='ordinary'&&!policy(s).ordinarySupportEnabled)return;
 // Ordinary body flow uses a smaller pre-existing per-edge quantum than pantry
 // meals. Require a full configured quantum, never arbitrary dust transfers.
 const quantum=kind==='ordinary'?Math.min(s.config.bond.foodPantries.transferPerTick,s.config.bond.adaptiveMorphology.edgeFlow)
  :s.config.bond.foodPantries.transferPerTick;
 const minimum=quantum*s.config.bond.adaptiveMorphology.flowEfficiency;
 if(!(minimum>0))return;
 if(delivered+1e-9<minimum)return;
 const edge=s.bonds.get(s.bondKey(donor.id,receiver.id));
 if(!edge||edge.dormant||!s.areAdjacent(donor,receiver))return;
 const memory=model(donor);
 if(memory.pending.length<MAX_PENDING&&!memory.pending.some(e=>e.partnerId===receiver.id)){
  if(pay(s,donor,policy(s).eventCost,'recordCost')){
   if(edge.experienceId===undefined)edge.experienceId=s.experienceNextEdge=(s.experienceNextEdge??0)+1;
   memory.pending.push({partnerId:receiver.id,edgeId:edge.experienceId,due:s.simulationTicks+DELAY,
    features:experienceFeatures(s,donor,receiver,receiver.energy-delivered),delivered});stats(s).admitted++;
   if(kind==='ordinary')stats(s).ordinaryAdmitted++;
  }
 }
 share(s,donor,receiver);
}
export function prepareExperienceMemory(s){
 if(!active(s)||s.experiencePreparedTick===s.simulationTicks)return;
 s.experiencePreparedTick=s.simulationTicks;const p=policy(s),c=stats(s);
 const byId=new Map(s.organisms.filter(m=>m.alive).map(m=>[m.id,m])),resolved=[];
 for(const edge of s.bonds.values())if(edge.experienceTrace!==undefined)edge.experienceTrace*=p.decay;
 for(const actor of byId.values()){
  const memory=model(actor);memory.weights=memory.weights.map(w=>w*p.decay);memory.confidence*=p.decay;
  const retained=[];
  for(const e of memory.pending){
   if(e.due>s.simulationTicks){retained.push(e);continue;}
   const partner=byId.get(e.partnerId),edge=s.bonds.get(s.bondKey(actor.id,e.partnerId));
   const connected=partner&&edge?.experienceId===e.edgeId&&!edge.dormant&&s.areAdjacent(actor,partner);
   const health=connected?clamp(partner.energy/Math.max(1,s.config.bond.supportThreshold,operating(s)(partner))):0;
   const outcome=clamp(health-(1-s.config.bond.adaptiveMorphology.flowEfficiency)-p.eventCost/Math.max(p.eventCost,e.delivered));
   resolved.push({actor,memory,e,edge:connected?edge:null,outcome});
  }
  memory.pending=retained;
 }
 // Laboratory-only negative control. Agents in learn mode never access this
 // cross-actor permutation. Singleton feedback uses a previous observed label;
 // report that distinction instead of claiming perfect dynamic traffic matching.
 const shift=resolved.length>1?1+((s.simulationTicks+s.seed)%(resolved.length-1)):0;
 for(let i=0;i<resolved.length;i++){
  const r=resolved[i],{memory,e}=r;
  let target=r.outcome;
  if(p.mode==='permuted'){
   if(resolved.length>1){target=resolved[(i+shift)%resolved.length].outcome;c.permuted++;}
   else {target=s.experienceControlHistory?.[0]??.5;c.singletonControls++;}
  }
  const prediction=predict(memory,e.features),error=target-prediction;
  c.squaredError+=error*error;c.meanSquaredError+=(target-memory.mean)**2;c.feedback++;
  if(r.outcome>.5)c.observedPositive++;else c.observedNegative++;
  const norm=Math.max(1,e.features.reduce((sum,x)=>sum+x*x,0));
  for(let j=0;j<DIM;j++)memory.weights[j]=clamp(memory.weights[j]+p.learningRate*error*e.features[j]/norm,-1,1);
  memory.mean+=p.learningRate*(target-memory.mean);memory.confidence+=p.learningRate*(1-memory.confidence);
  memory.localSamples=Math.min(255,memory.localSamples+1);
  if(r.edge)r.edge.experienceTrace=clamp((r.edge.experienceTrace??0)*(1-p.learningRate)+p.learningRate*target);
 }
 if(p.mode==='permuted'&&resolved.length){s.experienceControlHistory??=[];
  s.experienceControlHistory.push(...resolved.map(r=>r.outcome));s.experienceControlHistory=s.experienceControlHistory.slice(-16);}
}
export function experienceChoiceEnabled(s,actor){
 return ['learn','permuted','random'].includes(policy(s)?.mode)&&((actor.experienceMemory?.confidence??0)>1e-6);
}
export function chooseExperienceSite(s,actor,candidates){
 if(candidates.length<2||!experienceChoiceEnabled(s,actor))return candidates[0]??null;
 const memory=model(actor);let best=0,score=-Infinity;
 if(policy(s).mode==='random'){
  stats(s).choices++;s.experienceChoiceRandom??=createSeededRandom((s.seed^0x724da591)>>>0);
  if(s.experienceChoiceRandom()>=policy(s).maximumBias*memory.confidence)return candidates[0];
  const selected=Math.floor(s.experienceChoiceRandom()*candidates.length);
  if(selected===0)return candidates[0];stats(s).biasedChoices++;
  return {...candidates[selected],experienceSelected:true,experienceOriginal:candidates[0]};
 }
 for(let i=0;i<candidates.length;i++){
  const partners=candidates[i].anchor?[candidates[i].anchor]:(candidates[i].partners??[candidates[i].partner]).filter(m=>m&&m!==actor);
  const value=partners.length?partners.reduce((v,m)=>v+(m===actor||s.areAdjacent(actor,m)?predict(memory,experienceFeatures(s,actor,m)):.5),0)/partners.length:.5;
  if(value>score+1e-12){score=value;best=i;}
 }
 stats(s).choices++;
 if(best===0)return candidates[0];
 s.experienceChoiceRandom??=createSeededRandom((s.seed^0x724da591)>>>0);
 if(s.experienceChoiceRandom()<policy(s).maximumBias*memory.confidence){stats(s).biasedChoices++;
  return {...candidates[best],experienceSelected:true,experienceOriginal:candidates[0]};}
 return candidates[0];
}
export function chooseExperienceAnchor(s,actor,baseline,alternatives){
 const unique=[baseline,...alternatives.filter(m=>m!==baseline)];
 return chooseExperienceSite(s,actor,unique.map(anchor=>({anchor})));
}
// Count enacted choices, not merely proposed partners later ignored by a birth
// path. This marker has no role in ecology, fees, learning or selection.
export function noteExperienceBirth(s,child,site,partnerChanged=false){
 if(!site?.experienceSelected||child.experienceBirthTick!==undefined)return;
 const a=site.position,b=site.experienceOriginal?.position;
 const moved=a&&b&&(a.x!==b.x||a.y!==b.y);
 if(!moved&&!partnerChanged)return;
 child.experienceBirthTick=s.simulationTicks;stats(s).committedBirths++;
}
export function inheritExperienceMemory(s,parent,child){
 const p=policy(s);if(!active(s)||p.inheritance==='none'||p.inheritanceFraction===0||!parent.experienceMemory?.confidence)return;
 if(!pay(s,child,p.eventCost*p.inheritanceFraction,'inheritCost'))return;
 const a=parent.experienceMemory,b=model(child);s.experienceInheritanceRandom??=createSeededRandom((s.seed^0x2ef5a61b)>>>0);
 const noise=Array.from({length:DIM},()=>1+(s.experienceInheritanceRandom()-.5)*.1);
 const shift=p.inheritance==='scrambled'?1:0;
 b.weights=a.weights.map((w,i)=>clamp((i===0?w:a.weights[1+(i-1+shift)%3])*noise[i],-1,1));
 b.confidence=Math.min(p.inheritanceFraction,a.confidence*p.inheritanceFraction);b.mean=a.mean;
 b.localSamples=0;b.pending=[];stats(s).inherited++;
}
export function discardExperienceMemory(s,member){
 if(!active(s)||!member.experienceMemory)return;
 stats(s).abandonedDeath+=member.experienceMemory.pending.length;member.experienceMemory.pending=[];
}
export function resetExperienceMemory(s){
 for(const m of s.organisms??[])if(m.experienceMemory){m.experienceMemory.pending=[];m.experienceMemory.lastShareTick=-Infinity;}
 s.experienceStats=null;s.experiencePreparedTick=null;s.experienceChoiceRandom=null;
 s.experienceInheritanceRandom=null;s.experienceControlHistory=[];
 // Keep monotonic connection identities across carried, remapped physical edges.
}
export function experienceMemorySnapshot(s){
 const nodes=(s.organisms??[]).filter(m=>m.alive&&m.experienceMemory).map(m=>m.experienceMemory);
 return {...policy(s),...s.experienceStats,nodes:nodes.length,pending:nodes.reduce((v,m)=>v+m.pending.length,0),
  confidence:nodes.length?nodes.reduce((v,m)=>v+m.confidence,0)/nodes.length:0,
  weights:Array.from({length:DIM},(_,i)=>nodes.length?nodes.reduce((v,m)=>v+m.weights[i],0)/nodes.length:0)};
}
