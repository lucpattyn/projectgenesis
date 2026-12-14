import {createHash} from 'node:crypto';

export function canonical(value) {
  if(Array.isArray(value))return `[${value.map(canonical).join(',')}]`;
  if(value&&typeof value==='object')return `{${Object.keys(value).sort().map(k=>`${JSON.stringify(k)}:${canonical(value[k])}`).join(',')}}`;
  return JSON.stringify(value);
}
export const digest=value=>createHash('sha256').update(canonical(value)).digest('hex');
const booleanPaths=['bond.foodPantries.enabled','bond.foodPantries.adaptiveReuseEnabled','bond.foodPantries.reliableReservesEnabled',
 'bond.organismHarvest.enabled','bond.organismHarvest.reserveCaptureEnabled','bond.organismHarvest.wasteCaptureEnabled','bond.loopCirculation.enabled','bond.loopCirculation.closureEnabled','bond.reproductionRunway.enabled',
 'bond.adaptiveMorphology.learningEnabled','bond.adaptiveMorphology.renewalEnabled',
 'bond.reserveAccess.fastFeedingEnabled','bond.reserveAccess.nurseryEnabled','bond.reserveAccess.peerConnectionsEnabled',
 'bond.experienceMemory.sharing','bond.experienceMemory.ordinarySupportEnabled','bond.foodPantries.deliveryAuditEnabled','bond.localMessaging.positiveOnly',
 'ecology.partialHarvesting.enabled'];
const numericPaths={'bond.reproductionRunway.horizonTicks':[1,500],
 'bond.foodPantries.savingsFraction':[0,1],'bond.loopCirculation.efficiency':[0.01,1],
 'bond.localMessaging.cooldownTicks':[1,128],'organism.moveCost':[.5,1.5],
 'ecology.reproductionFoodUnitsPerOrganism':[2,5]};
const enumPaths={'energeticEconomics.accountingMode':['legacy','strict'],'bond.foodPantries.deliveryPolicy':['legacy','urgent'],'bond.experienceMemory.mode':['off','observe','learn','permuted','random'],
 'bond.experienceMemory.inheritance':['none','parent','scrambled'],
 'bond.localMessaging.mode':['reference','local-only','real','shuffled'],
 'bond.resourcePolicy.mode':['off','fixed','evolved','resampled','inherit-only']};
export function applyOverrides(config,overrides={}) {
  for(const [path,value] of Object.entries(overrides)) {
    if(enumPaths[path]){if(!enumPaths[path].includes(value))throw new Error(`Invalid mode: ${path}`);}
    else if(booleanPaths.includes(path)){if(typeof value!=='boolean')throw new Error(`Boolean required: ${path}`);}
    else if(numericPaths[path]) {
      const [min,max]=numericPaths[path];
      if(typeof value!=='number'||!Number.isFinite(value)||value<min||value>max)throw new Error(`Invalid value: ${path}`);
    } else throw new Error(`Unsupported parameter: ${path}`);
    const keys=path.split('.');let object=config;
    for(const key of keys.slice(0,-1)){if(!object?.[key])throw new Error(`Unknown configuration path: ${path}`);object=object[key];}
    object[keys.at(-1)]=value;
  }
}
const integer=(value,min,max,name)=>{
  if(!Number.isSafeInteger(value)||value<min||value>max)throw new Error(`Invalid ${name}`);return value;
};
const id=value=>typeof value==='string'&&/^[a-z][a-z0-9-]{0,63}$/.test(value);
export function validateManifest(input) {
  const m=structuredClone(input);
  const fields=['schemaVersion','id','question','profile','cycleTicks','sampleEvery','horizons','seedBlocks','treatments','control','resources','primaryMetric'];
  if(Object.keys(m).some(key=>!fields.includes(key)))throw new Error('Unknown manifest field');
  if(m.schemaVersion!==1||!id(m.id)||typeof m.question!=='string'||!m.question.trim())throw new Error('Manifest identity/question required');
  if(m.profile!=='adaptive-foraging')throw new Error('Only the explicit adaptive-foraging baseline is supported');
  integer(m.cycleTicks,1,100000,'cycleTicks');integer(m.sampleEvery,1,100000,'sampleEvery');
  if(!Array.isArray(m.horizons)||!m.horizons.length||new Set(m.horizons).size!==m.horizons.length)throw new Error('Unique horizons required');
  for(const h of m.horizons){integer(h,1,100000,'horizon');if(Math.ceil(h/m.sampleEvery)>2000)throw new Error('Too many samples');}
  if(!m.seedBlocks||!Object.keys(m.seedBlocks).length)throw new Error('Seed blocks required');
  const seen=new Set();
  for(const [block,seeds] of Object.entries(m.seedBlocks)) {
    if(!['screening','validation'].includes(block)||!Array.isArray(seeds)||!seeds.length)throw new Error('Invalid seed block');
    for(const seed of seeds){integer(seed,0,0xffffffff,'seed');if(seen.has(seed))throw new Error('Seed blocks must be disjoint and unique');seen.add(seed);}
  }
  if(!Array.isArray(m.treatments)||m.treatments.length<1||m.treatments.length>16)throw new Error('Invalid treatments');
  const names=new Set();
  for(const treatment of m.treatments) {
    if(!id(treatment.id)||names.has(treatment.id)||!treatment.overrides||typeof treatment.overrides!=='object'||Array.isArray(treatment.overrides)
      ||Object.keys(treatment).some(key=>!['id','label','overrides'].includes(key)))throw new Error('Invalid/duplicate treatment');
    names.add(treatment.id);
    // Validate the allowlist without needing to construct a world.
    for(const [path,value] of Object.entries(treatment.overrides)) {
      if(booleanPaths.includes(path)&&typeof value==='boolean')continue;
      if(enumPaths[path]?.includes(value))continue;
      const bounds=numericPaths[path];
      if(bounds&&typeof value==='number'&&Number.isFinite(value)&&value>=bounds[0]&&value<=bounds[1])continue;
      throw new Error(`Invalid treatment parameter: ${path}`);
    }
  }
  if(!names.has(m.control))throw new Error('Control must name a treatment');
  integer(m.resources?.maxWorkers,1,4,'maxWorkers');
  integer(m.resources?.maxJobSeconds,1,86400,'maxJobSeconds');
  integer(m.resources?.workerHeapMb,64,1024,'workerHeapMb');
  if(!['bondTicks','finalBonds','starvationDeaths','longestLineageTicks'].includes(m.primaryMetric))throw new Error('Invalid primary metric');
  if(seen.size*m.treatments.length*m.horizons.length>5000)throw new Error('Batch exceeds 5000 jobs');
  return m;
}
export function jobsFor(m,blocks) {
  const hash=digest(m),jobs=[];
  for(const block of blocks) {
    if(!m.seedBlocks[block])throw new Error(`Unknown seed block: ${block}`);
    for(const seed of m.seedBlocks[block])for(const ticks of m.horizons)for(const treatment of m.treatments) {
      const job={block,seed,ticks,treatment:treatment.id,overrides:treatment.overrides,cycleTicks:m.cycleTicks,
        sampleEvery:m.sampleEvery,profile:m.profile};
      jobs.push({...job,id:digest({manifest:hash,job})});
    }
  }
  return jobs;
}
