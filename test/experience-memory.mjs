import assert from 'node:assert/strict';
import {Simulation} from '../server/simulation/simulation.js';
import {ReincarnationController} from '../server/simulation/reincarnation.js';
import {MORPHOLOGY_PROFILES,prepareAdaptiveMorphology} from '../server/simulation/adaptive-morphology.js';
import {prepareExperienceMemory,recordSupportExperience,inheritExperienceMemory,chooseExperienceSite,resetExperienceMemory,
 experienceMemorySnapshot,validateExperienceMemory,discardExperienceMemory,experienceFeatures} from '../server/simulation/experience-memory.js';
import {captureCheckpoint,decodeCheckpoint,restoreCheckpoint,checkpointFingerprint} from '../server/checkpoints.js';

function fixture(mode='learn'){
 const s=new Simulation();s.stop();s.headlessObservationMode=true;
 Object.assign(s.config.bond.adaptiveMorphology,MORPHOLOGY_PROFILES['adaptive-foraging'],{enabled:true});
 s.config.bond.experienceMemory.mode=mode;validateExperienceMemory(s);
 s.organisms=s.organisms.slice(0,3);s.bonds.clear();
 const [a,young,old]=s.organisms;
 for(const [m,x] of [[a,10],[young,11],[old,9]])Object.assign(m,{x,y:10,energy:100,lastOperatingExpense:2});
 young.age=0;old.age=s.config.organism.maxAge*.9;
 return {s,a,young,old};
}
// Controlled task: external fixture supplies identical donor meals and controlled
// partner failure. This proves credit assignment, not survival in the ecosystem.
function episode(f,reverse=false){
 const {s,a,young,old}=f;
 for(const b of [young,old]){
  s.bonds.set(s.bondKey(a.id,b.id),{firstId:a.id,secondId:b.id,reserve:3,strength:1});
  a.energy=100;b.energy=69;a.energy-=1;b.energy+=1;
  recordSupportExperience(s,a,b,1);
 }
 const failed=reverse?young:old;
 s.bonds.delete(s.bondKey(a.id,failed.id));
 for(let i=0;i<32;i++){s.simulationTicks++;prepareExperienceMemory(s);}
}
const real=fixture(),sham=fixture('permuted');
for(let i=0;i<28;i++){episode(real);episode(sham);}
const controlled={truthfulMSE:real.s.experienceStats.squaredError/real.s.experienceStats.feedback,
 meanOnlyMSE:real.s.experienceStats.meanSquaredError/real.s.experienceStats.feedback,
 permutedMSE:sham.s.experienceStats.squaredError/sham.s.experienceStats.feedback,
 matchedFees:real.s.experienceStats.recordCost,episodes:real.s.experienceStats.feedback};
const value=(f,b)=>.5+f.a.experienceMemory.weights.reduce((v,w,i)=>v+w*experienceFeatures(f.s,f.a,b)[i],0);
assert.ok(value(real,real.young)>value(real,real.old)+.12,'learn remaining-life context');
assert.ok(value(sham,sham.young)<value(sham,sham.old)-.12,'permuted labels reverse preference');
assert.equal(real.s.experienceStats.recordCost,sham.s.experienceStats.recordCost,'matched controlled fees');
assert.equal(real.s.experienceStats.feedback,sham.s.experienceStats.feedback);
assert.ok(real.s.experienceStats.squaredError<real.s.experienceStats.meanSquaredError,'beat mean-only prequential predictor');
// Transfer acquired context weights into cold descendants, not topology IDs.
const children={};
for(const inheritance of ['none','parent','scrambled']){
 const child=fixture().a;child.id=10000+Object.keys(children).length;
 real.s.config.bond.experienceMemory.inheritance=inheritance;
 inheritExperienceMemory(real.s,real.a,child);
 const start=real.s.experienceStats.biasedChoices;
 for(let i=0;i<10000;i++)chooseExperienceSite(real.s,child,[{partner:real.old},{partner:real.young}]);
 children[inheritance]=(real.s.experienceStats.biasedChoices??0)-(start??0);
 assert.equal(child.experienceMemory?.localSamples??0,0);
}
assert.equal(children.none,0);assert.ok(children.parent>100,'weak prior transfers useful ranking before own lessons');
assert.ok(children.parent>children.scrambled,'context alignment matters in controlled transfer');
controlled.inheritedChoiceChanges=children;
real.s.config.bond.experienceMemory.inheritance='none';
const rng=real.s.random.getState(),candidates=[{partner:real.old},{partner:real.young}];
for(let i=0;i<1000;i++)chooseExperienceSite(real.s,real.a,candidates);
assert.ok(real.s.experienceStats.biasedChoices>30,'acquired preference changes decisions');
assert.equal(real.s.random.getState(),rng,'policy choices never reroll ecology');
for(let i=0;i<48;i++)episode(real,true);
assert.ok(value(real,real.old)>value(real,real.young)+.12,'learn reversal rather than freeze first winner');
const learned=structuredClone(real.a.experienceMemory);
for(let i=0;i<1000;i++){real.s.simulationTicks++;prepareExperienceMemory(real.s);}
assert.ok(real.a.experienceMemory.confidence<learned.confidence*.01,'forget without evidence');

let {s,a,young,old}=fixture('off');const opening=a.energy,state=s.random.getState();
recordSupportExperience(s,a,young,1);prepareExperienceMemory(s);
assert.equal(a.experienceMemory,undefined);assert.equal(a.energy,opening);assert.equal(s.random.getState(),state);
assert.equal(chooseExperienceSite(s,a,[{partner:young},{partner:old}]).partner,young);
{
 const f=fixture('random');
 f.a.experienceMemory={weights:[1,-1,1,-1],confidence:1,localSamples:10,mean:.5,pending:[],lastShareTick:-Infinity};
 const ecological=f.s.random.getState(),sequence=[];
 for(let i=0;i<1000;i++)sequence.push(chooseExperienceSite(f.s,f.a,[{partner:f.young},{partner:f.old}]).partner.id);
 assert.ok(f.s.experienceStats.biasedChoices>50&&f.s.experienceStats.biasedChoices<250);
 f.s.experienceChoiceRandom=null;f.a.experienceMemory.weights=[-1,1,-1,1];
 const again=Array.from({length:1000},()=>chooseExperienceSite(f.s,f.a,[{partner:f.young},{partner:f.old}]).partner.id);
 assert.deepEqual(sequence,again,'random capability control ignores learned value content');
 assert.equal(f.s.random.getState(),ecological);
}
({s,a,young,old}=fixture());
s.bonds.set(s.bondKey(a.id,young.id),{firstId:a.id,secondId:young.id,reserve:3});
a.energy=0;recordSupportExperience(s,a,young,1);assert.equal(a.energy,0);assert.equal(a.experienceMemory.pending.length,0);
a.energy=100;recordSupportExperience(s,a,young,1);const edgeId=a.experienceMemory.pending[0].edgeId;
s.bonds.set(s.bondKey(a.id,young.id),{firstId:a.id,secondId:young.id,reserve:3,experienceId:edgeId+1});
for(let i=0;i<32;i++){s.simulationTicks++;prepareExperienceMemory(s);}
assert.equal(s.experienceStats.observedNegative,1,'recreated edge cannot spoof old acknowledgement');
assert.ok(s.experienceStats.recordCost>0);
s.config.bond.experienceMemory.inheritance='parent';
a.experienceMemory={weights:[.1,.2,.3,.4],confidence:.8,localSamples:10,mean:.7,pending:[{partnerId:123}],lastShareTick:-Infinity};
old.energy=100;const oldEnergy=old.energy;inheritExperienceMemory(s,a,old);
assert.ok(old.energy<oldEnergy);assert.equal(old.experienceMemory.localSamples,0);assert.deepEqual(old.experienceMemory.pending,[]);
assert.ok(old.experienceMemory.confidence<=.15);assert.notEqual(old.experienceMemory.weights,a.experienceMemory.weights);
const before=structuredClone(a.experienceMemory);s.config.bond.experienceMemory.sharing=true;
s.bonds.get(s.bondKey(a.id,young.id)).experienceId=edgeId+2;
young.energy=100;recordSupportExperience(s,a,young,1);
assert.equal(s.experienceStats.shared,1);assert.equal(young.experienceMemory.localSamples,0);
assert.ok(s.experienceStats.sharingCost>0);
const shared=s.experienceStats.shared;recordSupportExperience(s,young,old,1);
assert.equal(s.experienceStats.shared,shared,'no remote broadcasts/hearsay authority');
const energy=a.energy;recordSupportExperience(s,a,young,.001);assert.equal(a.energy,energy,'tiny trickle cannot mint episodes');
discardExperienceMemory(s,a);assert.equal(a.experienceMemory.pending.length,0);
a.experienceMemory.pending.push({partnerId:777});resetExperienceMemory(s);
assert.equal(a.experienceMemory.pending.length,0);assert.deepEqual(a.experienceMemory.weights,before.weights,'carry retains general learned weights');
assert.equal(s.experienceStats,null);
// A snapshot cannot allocate or mutate memory.
const bytes=JSON.stringify(s);experienceMemorySnapshot(s);assert.equal(JSON.stringify(s),bytes);
for(const enabled of [false,true]){
 const f=fixture('observe');f.s.config.bond.experienceMemory.ordinarySupportEnabled=enabled;
 f.s.config.bond.adaptiveMorphology.alignedBudgetsEnabled=true;
 f.s.bonds.set(f.s.bondKey(f.a.id,f.young.id),{firstId:f.a.id,secondId:f.young.id,reserve:3,strength:1});
 f.a.energy=f.s.getReproductionEnergyFloor(f.a)+10;f.young.energy=30;
 prepareAdaptiveMorphology(f.s);
 assert.equal(f.s.experienceStats?.ordinaryAdmitted??0,enabled?1:0,'ordinary meals teach only in explicit revision');
 assert.ok(f.s.morphologyStats.shared>.09,'a real full ordinary transfer quantum occurred');
}
// End-to-end actuator test: the same position, a different valid anchor, the
// exact old seed budget. Merely changing a plan is not a birth/action success.
for(const selected of [false,true])for(const renewal of [false,true]){
 const f=fixture(),{s,a,young,old}=f;
 s.config.bond.adaptiveMorphology.alignedBudgetsEnabled=true;
 s.morphologyStats={};
 s.config.organism.mutationRate=0;a.age=s.config.organism.maxAge*(renewal?.6:.1);a.energy=300;
 for(const m of [young,old]){m.age=0;m.energy=60;m.brainExecution={effectors:{reproduce:0}};}
 young.age=s.config.organism.maxAge*.9;
 a.brainExecution={effectors:{reproduce:1}};
 s.config.bond.experienceMemory.mode=selected?'learn':'off';
 a.experienceMemory={weights:[0,.5,0,0],confidence:1,localSamples:10,mean:.5,pending:[],lastShareTick:-Infinity};
 s.experienceChoiceRandom=()=>0; // Controlled choice draw, not an ecological RNG override.
 for(const b of [young,old])s.bonds.set(s.bondKey(a.id,b.id),{firstId:a.id,secondId:b.id,strength:1,reserve:3});
 const facet={key:'test-actuator',memberIds:[a.id,young.id,old.id]},position={x:10,y:11};
 s.getStrongestFacetForMember=()=>facet;s.getReproductionOpportunity=()=>({opportunity:1});
 s.findFacetBirthSite=()=>({position,partner:young});
 s.handleReproduction();const child=s.organisms.at(-1);
 assert.equal(s.organisms.length,4);assert.equal(child.parentId,a.id);
 assert.equal(s.structuralBirthSeeds.has(s.bondKey(old.id,child.id)),selected,'trained choice funds the actual mentor');
 assert.equal(s.structuralBirthSeeds.has(s.bondKey(young.id,child.id)),renewal&&!selected,'no free additional partner');
 assert.equal(s.structuralBirthSeeds.has(s.bondKey(a.id,child.id)),!selected||renewal,'single-seed commitment replaces rather than adds');
 assert.equal(s.experienceStats?.committedBirths??0,selected?1:0);
 assert.equal([...s.structuralBirthSeeds.values()].reduce((v,n)=>v+n,0),s.config.bond.buddingReserveInvestment+(renewal?4:0),'same physical seed investment');
}

// Full physical runs/checkpoint resume, including pending feedback and cycle carry.
const fingerprint=await checkpointFingerprint();
function scene(){const sim=new Simulation();sim.stop();sim.headlessObservationMode=true;
 Object.assign(sim.config.bond.adaptiveMorphology,MORPHOLOGY_PROFILES['adaptive-foraging']);
 Object.assign(sim.config.bond.experienceMemory,{mode:'learn',inheritance:'parent',sharing:true,ordinarySupportEnabled:true});
 Object.assign(sim.config.bond.foodPantries,{enabled:true,adaptiveReuseEnabled:true,reliableReservesEnabled:true});
 Object.assign(sim.config.bond.loopCirculation,{enabled:true,closureEnabled:true});
 const controller=new ReincarnationController({seed:713301,cycleTicks:260,adaptiveMorphologyEnabled:true});
 controller.applyRecipe(sim,controller.chooseRecipe());sim.stop();return {sim,controller};}
const original=scene();for(let i=0;i<215;i++){original.sim.step();original.controller.observe(original.sim);}
// Force an accounted local meal in the checkpoint fixture, so the resume test
// necessarily contains pending credit, not just an idle mode flag.
const edge=[...original.sim.bonds.values()].find(e=>!e.dormant);
assert.ok(edge,'grown checkpoint fixture has a physical connection');
const donor=original.sim.organisms.find(m=>m.id===edge.firstId),receiver=original.sim.organisms.find(m=>m.id===edge.secondId);
donor.energy=Math.max(donor.energy,original.sim.getBondFundingFloor(donor)+10);
donor.energy-=1;receiver.energy+=1;recordSupportExperience(original.sim,donor,receiver,1);
assert.ok(donor.experienceMemory.pending.length>0);
donor.experienceMemory.weights=[0,.2,.1,.1];donor.experienceMemory.confidence=.5;
chooseExperienceSite(original.sim,donor,[{partner:donor},{partner:receiver}]);
assert.ok(original.sim.experienceChoiceRandom,'non-ecological choice RNG exists in checkpoint');
const duplicate=scene();restoreCheckpoint(duplicate.sim,duplicate.controller,
 decodeCheckpoint(captureCheckpoint(original.sim,original.controller,fingerprint),fingerprint));
let feedbackSeen=original.sim.experienceStats?.feedback??0;
for(let i=0;i<55;i++){
 original.sim.step();original.controller.observe(original.sim);duplicate.sim.step();duplicate.controller.observe(duplicate.sim);
 assert.deepEqual(decodeCheckpoint(captureCheckpoint(original.sim,original.controller,fingerprint),fingerprint),
  decodeCheckpoint(captureCheckpoint(duplicate.sim,duplicate.controller,fingerprint),fingerprint),'memory checkpoint replay');
 feedbackSeen=Math.max(feedbackSeen,original.sim.experienceStats?.feedback??0);
}
assert.ok(original.controller.cycle>=1);
assert.ok(feedbackSeen>0,'real ordinary support supplies ecological feedback before/after world counter reset');
console.log(JSON.stringify({fixedTask:'passed',...controlled,feedback:real.s.experienceStats.feedback,
 realDecisions:real.s.experienceStats.biasedChoices,
 largestWorldFeedback:feedbackSeen}));
process.exit(0);
