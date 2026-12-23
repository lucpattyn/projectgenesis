export const referenceGenes={reshapeMinimumGain:.08,edgeFlow:.6};
export function validationState(c) {
 return c.validation??={version:1,champion:{name:'reference',labGenes:{...referenceGenes}},queue:[],results:[],nextId:1,skipped:0};
}
export function enqueueValidation(c,recipe,config) {
 const s=validationState(c);
 if(s.queue.length>=4){s.skipped++;return;}
 const id=s.nextId++;
 s.queue.push({id,habitat:recipe.habitat??null,candidate:structuredClone(recipe),parent:structuredClone(recipe.validationParent??s.champion),
  config:structuredClone(config),round:1,seeds:[0,1,2].map(i=>(904001+id*7919+i*101)>>>0),ticks:1000});
}
export function judgePairs(pairs) {
 const total=(side,key)=>pairs.reduce((s,p)=>s+p[side][key],0);
 const ratio=(side,key,denom)=>total(side,key)/Math.max(1,total(side,denom));
 const parent=total('parent','bondTicks'),candidate=total('candidate','bondTicks');
 const wins=pairs.filter(p=>p.candidate.bondTicks>p.parent.bondTicks).length;
 const guardrails=ratio('candidate','starvation','memberTicks')<=ratio('parent','starvation','memberTicks')+0.0001
  &&ratio('candidate','expense','memberTicks')<=ratio('parent','expense','memberTicks')*1.05+1e-9
  &&ratio('candidate','work','memberTicks')+1e-9>=ratio('parent','work','memberTicks')*.95;
 const promoted=guardrails&&candidate>Math.max(parent*1.05,parent+1)&&wins>=Math.ceil(pairs.length*2/3);
 return {status:promoted?'promoted':guardrails&&candidate>=parent?'uncertain':'rejected',wins,seeds:pairs.length,
  bondTicks:{parent,candidate},guardrails};
}
export function acceptValidation(c,job,pairs) {
 const s=validationState(c),all=[...(job.previousPairs??[]),...pairs],decision=judgePairs(all);
 s.queue=s.queue.filter(j=>j.id!==job.id);
 const slot=job.habitat?s.habitats[job.habitat]:s;
 const stale=JSON.stringify(slot.champion.labGenes)!==JSON.stringify(job.parent.labGenes);
 if(stale&&decision.status==='promoted')decision.status='stale-parent';
 if(decision.status==='promoted')slot.champion={name:job.candidate.name,labGenes:{...job.candidate.labGenes},validationId:job.id};
 if(decision.status==='uncertain'&&job.round===1&&s.queue.length<4)
  s.queue.push({...job,round:2,previousPairs:all,seeds:job.seeds.map(seed=>(seed+104729)>>>0)});
 s.results.push({id:job.id,habitat:job.habitat,round:job.round,candidate:job.candidate,parent:job.parent,...decision,pairs:all});
 if(s.results.length>24)s.results.shift();
 return s.results.at(-1);
}
