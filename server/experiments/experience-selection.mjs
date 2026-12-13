// Analysis only. Never imported by simulation or used to reward living actors.
const priority=['learn','inherited','shared','inherited-shared'];
const mean=(rows,key)=>rows.reduce((v,r)=>v+r[key],0)/rows.length;
const burden=rows=>rows.reduce((v,r)=>v+r.starvationDeaths,0)/Math.max(1,rows.reduce((v,r)=>v+r.organismTicks,0));
export function selectMemoryCandidate(records,seeds,treatments){
 const byKey=new Map();
 for(const r of records){
  if(r.status!=='completed')throw new Error('Selection requires all planned jobs completed');
  const key=`${r.job.seed}:${r.job.treatment}`;
  if(byKey.has(key))throw new Error('Duplicate selection unit');byKey.set(key,r.outcome);
 }
 for(const seed of seeds)for(const id of treatments){const o=byKey.get(`${seed}:${id}`);
  if(!o)throw new Error('Selection requires all planned pairs');
  for(const k of ['longestLineageTicks','bondTicks','starvationDeaths','organismTicks'])
   if(!Number.isFinite(o[k])||o[k]<0)throw new Error(`Invalid selection metric ${k}`);
 }
 const rows=id=>seeds.map(seed=>byKey.get(`${seed}:${id}`)),reference=rows('observe');
 const gates=priority.filter(id=>treatments.includes(id)).map(id=>{
  const a=rows(id),primaryRatio=mean(a,'longestLineageTicks')/Math.max(1,mean(reference,'longestLineageTicks'));
  const bondRatio=mean(a,'bondTicks')/Math.max(1,mean(reference,'bondTicks'));
  const base=burden(reference),rate=burden(a),hungerRatio=base?rate/base:rate?Infinity:1;
  const wins=a.filter((o,i)=>o.longestLineageTicks>reference[i].longestLineageTicks).length;
  const worstRatio=Math.min(...a.map((o,i)=>o.longestLineageTicks/Math.max(1,reference[i].longestLineageTicks)));
  return {id,primaryRatio,bondRatio,hungerRatio:Number.isFinite(hungerRatio)?hungerRatio:'infinite',wins,worstRatio,
   passes:primaryRatio>=1.05&&bondRatio>=.95&&hungerRatio<=1.05&&wins>=2&&worstRatio>=.8};
 });
 const passing=gates.find(g=>g.passes),selected=passing?.id??'learn';
 const selectedPrimary=mean(rows(selected),'longestLineageTicks');
 const comparisons=Object.fromEntries(['random','permuted','scrambled'].filter(id=>treatments.includes(id))
  .map(id=>[id,{selectedMean:selectedPrimary,controlMean:mean(rows(id),'longestLineageTicks'),
   selectedHigher:selectedPrimary>mean(rows(id),'longestLineageTicks')}]));
 return {selected,diagnosticOnly:!passing,gates,comparisons,
  rule:'First gate-passing candidate in learn/inherited/shared/inherited-shared order; otherwise basic learn as diagnostic. No post-validation reselection.',
  warning:'Exploratory small-n selection, not proof of intelligence or a corrected multiple-comparison test.'};
}
