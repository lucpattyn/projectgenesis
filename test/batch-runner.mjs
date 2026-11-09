import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,stat,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {availableParallelism,hostname} from 'node:os';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {validateManifest,jobsFor,digest} from '../server/experiments/batch-manifest.mjs';
import {runJob} from '../server/experiments/batch-job.mjs';
import {runBatch} from '../server/experiments/batch-runner.mjs';
import {pairedEstimate} from '../server/experiments/batch-summary.mjs';
import {BatchObserver} from '../server/experiments/batch-observer.mjs';
import {graphState} from '../server/experiments/batch-state.mjs';
import {Simulation} from '../server/simulation/simulation.js';
import {ReincarnationController} from '../server/simulation/reincarnation.js';
import {MORPHOLOGY_PROFILES} from '../server/simulation/adaptive-morphology.js';

const manifest={schemaVersion:1,id:'runner-fixture',question:'Infrastructure-only deterministic test',profile:'adaptive-foraging',
 cycleTicks:20,sampleEvery:10,horizons:[45],seedBlocks:{screening:[101,202],validation:[303]},control:'control',primaryMetric:'bondTicks',
 treatments:[{id:'control',overrides:{}},{id:'runway',overrides:{'bond.reproductionRunway.enabled':true}}],
 resources:{maxWorkers:2,maxJobSeconds:60,workerHeapMb:256}};
assert.deepEqual(validateManifest(manifest),manifest);
assert.throws(()=>validateManifest({...manifest,seedBlocks:{screening:[1],validation:[1]}}),/disjoint/);
assert.throws(()=>validateManifest({...manifest,ignoredSetting:5}),/Unknown/);
assert.throws(()=>validateManifest({...manifest,treatments:[{id:'control',overrides:{'__proto__.x':1}}]}),/Invalid/);
assert.deepEqual(pairedEstimate([]),{n:0,meanDifference:null,bootstrap95:null});
assert.equal(pairedEstimate([2]).bootstrap95,null);
assert.equal(pairedEstimate([1,2,3]).meanDifference,2);
assert.deepEqual(pairedEstimate([1,2,3]),pairedEstimate([1,2,3]));
const shared={x:1};assert.notEqual(digest(graphState({a:shared,b:shared})),digest(graphState({a:{x:1},b:{x:1}})),'state hash preserves alias identity');
assert.notEqual(digest(graphState(NaN)),digest(graphState(null)));

function graphFixture() {
 const store=new Map(),edges=new Map(),sim={organisms:[],bonds:new Map(),areAdjacent:()=>true,bondKey:(a,b)=>[a,b].sort((x,y)=>x-y).join(':')};
 const set=groups=>{
  const ids=new Set(groups.flat());
  sim.organisms=[...ids].map(id=>{if(!store.has(id))store.set(id,{id,alive:true});return store.get(id);});
  sim.bonds.clear();
  for(const group of groups)for(let i=1;i<group.length;i++) {
   const key=sim.bondKey(group[i-1],group[i]);
   if(!edges.has(key))edges.set(key,{firstId:group[i-1],secondId:group[i],reserve:1});
   sim.bonds.set(key,edges.get(key));
  }
 };
 return {sim,set};
}
for(const actualDeaths of [true,false]) {
 const {sim,set}=graphFixture(),observer=new BatchObserver();set([[1,2,3,4]]);observer.observe(sim,0);
 for(let i=1;i<=4;i++) {
  const before=observer.alive(sim);set([[1+i,2+i,3+i,4+i]]);
  if(actualDeaths)observer.noteDeaths(before,observer.alive(sim));observer.observe(sim,i);
 }
 assert.equal(observer.summary().lineagesStarted,1);
 assert.equal(observer.summary().founderReplacements,1);
 assert.equal(observer.summary().lineagesOutlivingFounders,actualDeaths?1:0,'cycle removal is not founder death');
 assert.equal(observer.summary().longestLineageTicks,5);
}
{
 const {sim,set}=graphFixture(),observer=new BatchObserver();set([[1,2,3,4],[5,6,7,8]]);observer.observe(sim,0);
 set([[1,2,3,4,5,6,7,8]]);observer.observe(sim,1);
 assert.equal(observer.summary().lineagesStarted,3,'ambiguous merge must start a new lineage');
 assert.equal(observer.summary().lineagesEnded,2);
 set([[1,2,3,4],[5,6,7,8]]);observer.observe(sim,2);
 assert.equal(observer.summary().lineagesStarted,5,'ambiguous split must not select an immortal branch');
}
const job=jobsFor(manifest,['screening'])[0];
const a=runJob({...job,ticks:30}),b=runJob({...job,ticks:45});
assert.deepEqual(a.outcome.rows,b.outcome.rows.filter(row=>row.elapsed<=30),'longer horizon must preserve shorter prefix');
const off=runJob({...job,ticks:5,overrides:{'bond.foodPantries.enabled':false}});
assert.equal(off.outcome.pantryFed,0);assert.equal(off.outcome.maxPantryResidual,0);
// Observer IDs, cache reads and metrics must not alter the ecology itself.
const baseline=new Simulation();baseline.stop();baseline.headlessObservationMode=true;
Object.assign(baseline.config.bond.adaptiveMorphology,MORPHOLOGY_PROFILES['adaptive-foraging']);
Object.assign(baseline.config.bond.foodPantries,{enabled:true,adaptiveReuseEnabled:true,reliableReservesEnabled:true});
baseline.config.bond.organismHarvest.enabled=true;
Object.assign(baseline.config.bond.loopCirculation,{enabled:true,closureEnabled:true});baseline.config.bond.reproductionRunway.enabled=false;
const baseController=new ReincarnationController({seed:160104,cycleTicks:260,adaptiveMorphologyEnabled:true});
baseController.applyRecipe(baseline,baseController.chooseRecipe());baseline.stop();
for(let i=1;i<=280;i++){baseline.step();if(i<280)baseController.observe(baseline);}
const withoutIds=value=>JSON.parse(JSON.stringify(value,(key,v)=>key==='batchObservationId'?undefined:v));
runJob({...job,seed:160104,ticks:280,cycleTicks:260,sampleEvery:100},{onFinal:(sim,controller)=>{
 assert.deepEqual(withoutIds(sim.getSnapshot()),withoutIds(baseline.getSnapshot()),'observer must not affect visible/physical outcomes');
 assert.equal(sim.random.getState(),baseline.random.getState());assert.deepEqual(controller.snapshot(sim),baseController.snapshot(baseline));
}});baseline.stop();

const root=await mkdtemp(join(tmpdir(),'genesis-batch-tests-')),serial=join(root,'serial'),parallel=join(root,'parallel');
const first=await runBatch(manifest,{outDir:serial,maxJobs:1});assert.equal(first.executed,1);assert.ok(first.remaining>0);
const saved=jobsFor(manifest,['screening'])[0],savedPath=join(serial,'runs',`${saved.id}.json`),before=await readFile(savedPath,'utf8'),mtime=(await stat(savedPath)).mtimeMs;
const resumed=await runBatch(manifest,{outDir:serial});assert.equal(resumed.executed,3);assert.equal(resumed.skipped,1);
assert.equal(await readFile(savedPath,'utf8'),before);assert.equal((await stat(savedPath)).mtimeMs,mtime,'completed results must not be rewritten');
const repeated=await runBatch(manifest,{outDir:serial});assert.equal(repeated.executed,0);assert.equal(repeated.skipped,4);
assert.equal(repeated.complete,true);
const concurrent=await runBatch(manifest,{outDir:parallel,workers:Math.min(2,availableParallelism())});assert.equal(concurrent.failed,0);
for(const planned of jobsFor(manifest,['screening'])) {
 const x=JSON.parse(await readFile(join(serial,'runs',`${planned.id}.json`),'utf8'));
 const y=JSON.parse(await readFile(join(parallel,'runs',`${planned.id}.json`),'utf8'));
 assert.equal(x.outcomeDigest,y.outcomeDigest,'worker count must not change final state or observations');
 assert.deepEqual(x.outcome,y.outcome);assert.ok(x.cost.threadCpuMs===null||x.cost.threadCpuMs>=0);
}
assert.deepEqual(resumed.summary,concurrent.summary,'summary excludes scheduling/runtime noise');
assert.deepEqual(concurrent.summary.unrequestedBlocks,['validation']);
const validation=await runBatch(manifest,{outDir:serial,blocks:['validation']});assert.equal(validation.executed,2);
assert.deepEqual(validation.summary.unrequestedBlocks,[]);
await assert.rejects(runBatch({...manifest,question:'different question'},{outDir:serial}),/mismatch/);
await assert.rejects(runBatch(manifest,{outDir:join(root,'too-many'),workers:3}),/bound/);
const bad=JSON.parse(before);bad.outcome.bondTicks++;
await writeFile(savedPath,JSON.stringify(bad));
await assert.rejects(runBatch(manifest,{outDir:serial}),/Invalid saved result/);
// A failed record is explicit, resumable and not silently retried.
const failed=JSON.parse(before);delete failed.recordDigest;delete failed.outcome;delete failed.outcomeDigest;delete failed.cost;
failed.status='failed';failed.error={name:'FixtureFailure',message:'Injected persisted failure'};failed.recordDigest=digest(failed);
await writeFile(savedPath,JSON.stringify(failed));
const notRetried=await runBatch(manifest,{outDir:serial});assert.equal(notRetried.executed,0);
assert.equal(notRetried.summary.groups[0].pairs[0].missingSeeds.length,1);
const retried=await runBatch(manifest,{outDir:serial,retryFailed:true});assert.equal(retried.executed,1);assert.equal(retried.failed,0);
const abort=new AbortController();
const cancelled=await runBatch(manifest,{outDir:join(root,'cancelled'),signal:abort.signal,
 onEvent:event=>{if(event.type==='started')abort.abort();}});
assert.equal(cancelled.cancelled,true);assert.equal(cancelled.executed,0);
const afterCancel=await runBatch(manifest,{outDir:join(root,'cancelled'),maxJobs:1});assert.equal(afterCancel.executed,1);
const locked=join(root,'locked');await mkdir(locked);
const lockPath=join(locked,'.batch-lock.json');
await writeFile(lockPath,JSON.stringify({kind:'genesis-batch-lock',host:hostname(),pid:process.pid,token:'fixture'}));
await assert.rejects(runBatch(manifest,{outDir:locked,recoverLock:true}),/live runner/);
const child=spawn(process.execPath,['-e','process.exit(0)'],{windowsHide:true,stdio:'ignore'});await once(child,'exit');
await writeFile(lockPath,JSON.stringify({kind:'genesis-batch-lock',host:hostname(),pid:child.pid,token:'stale-fixture'}));
await assert.rejects(runBatch(manifest,{outDir:locked}),/locked/);
const recovered=await runBatch(manifest,{outDir:locked,recoverLock:true,maxJobs:0});assert.equal(recovered.executed,0);
const slow={...manifest,id:'timeout-fixture',horizons:[100000],sampleEvery:5000,seedBlocks:{screening:[101]},
 treatments:[{id:'control',overrides:{}}],resources:{...manifest.resources,maxJobSeconds:1}};
const timed=await runBatch(slow,{outDir:join(root,'timeout')});
assert.equal(timed.failed,1);assert.equal(timed.totalFailed,1);assert.equal(timed.complete,false);
const timeoutRepeat=await runBatch(slow,{outDir:join(root,'timeout')});assert.equal(timeoutRepeat.executed,0);assert.equal(timeoutRepeat.totalFailed,1);
console.log('Batch validation, founder continuity/deaths, splits/merges, disabled pantries, prefix parity, serial/parallel identity, resume/no duplicates, held-out blocks, tamper/failure/retry and cancellation passed.');
