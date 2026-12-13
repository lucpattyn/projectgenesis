import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {once} from 'node:events';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
const directory=await mkdtemp(join(tmpdir(),'genesis-experience-server-')),checkpoint=join(directory,'memory.json');
const cleanEnv=Object.fromEntries(Object.entries(process.env).filter(([key])=>!key.startsWith('GENESIS_')));
async function launch(extra={}){
 const probe=createServer();probe.listen(0,'127.0.0.1');await once(probe,'listening');const port=probe.address().port;
 await new Promise(resolve=>probe.close(resolve));
 const code=`import {DEFAULT_CONFIG} from './server/simulation/config.js';
 DEFAULT_CONFIG.server.port=${port};DEFAULT_CONFIG.server.host='127.0.0.1';
 await import('./server/index.js');
 process.on('message',m=>{if(m==='checkpoint-shutdown')process.emit('SIGTERM');});`;
 const child=spawn(process.execPath,['--env-file=config/demo-experience-memory.env','--input-type=module','-e',code],
  {cwd:process.cwd(),windowsHide:true,stdio:['ignore','pipe','pipe','ipc'],
   env:{...cleanEnv,GENESIS_CHECKPOINT_PATH:checkpoint,GENESIS_CHECKPOINT_INTERVAL_TICKS:'10',...extra}});
 let logs='';child.stdout.on('data',c=>logs+=c);child.stderr.on('data',c=>logs+=c);
 const base=`http://127.0.0.1:${port}`;
 const state=async()=>{const r=await fetch(`${base}/api/state`,{signal:AbortSignal.timeout(5000)});
  if(!r.ok)throw new Error(`HTTP ${r.status}`);return r.json();};
 const post=async(path,body)=>{const r=await fetch(`${base}${path}`,{method:'POST',headers:{'content-type':'application/json'},
  body:JSON.stringify(body),signal:AbortSignal.timeout(5000)});assert.equal(r.status,200);return r.json();};
 const stop=async()=>{
  if(child.exitCode!==null)return;
  const ended=once(child,'exit');child.send('checkpoint-shutdown');
  const result=await Promise.race([ended,delay(15000).then(()=>{throw new Error(`Checkpoint shutdown timed out: ${logs}`);})]);
  assert.equal(result[0],0,logs);
 };
 const kill=async()=>{if(child.exitCode===null){const ended=once(child,'exit');child.kill();await ended;}};
 try{
  for(let i=0;i<100;i++){
   if(child.exitCode!==null)throw new Error(logs);
   try{await state();return {state,post,stop,kill};}catch{await delay(100);}
  }
  throw new Error(`Active memory server did not start: ${logs}`);
 }catch(e){await kill();throw e;}
}
let first,second;
try{
 first=await launch();await first.post('/api/settings',{speed:5});let before;
 for(let i=0;i<200;i++){
  before=await first.state();if(before.statistics.tick>=160&&(before.bonding.experienceMemory.feedback??0)>0)break;
  await delay(100);
 }
 before=await first.post('/api/control',{action:'pause'});before=await first.post('/api/settings',{speed:1});
 assert.ok(before.bonding.experienceMemory.feedback>0,'checkpoint must contain acquired experience, not an idle flag');
 const tick=before.statistics.tick;await first.stop();
 second=await launch({GENESIS_EXPERIENCE_MEMORY:'off',GENESIS_EXPERIENCE_INHERITANCE:'none',GENESIS_EXPERIENCE_ORDINARY_SUPPORT:'0',GENESIS_SEED:'1'});
 const after=await second.state();
 assert.equal(after.statistics.tick,tick);assert.equal(after.controls.paused,true);assert.equal(after.controls.speed,1);
 assert.equal(after.settings.universeSeed,before.settings.universeSeed,'saved world takes precedence over new seed');
 assert.deepEqual(after.bonding.experienceMemory,before.bonding.experienceMemory,'real model, pending credit and flags survive restart');
 assert.deepEqual(after.organisms,before.organisms);assert.deepEqual(after.bonds,before.bonds);
 assert.equal(after.bonding.experienceMemory.mode,'learn');assert.equal(after.bonding.experienceMemory.inheritance,'parent');
 await second.post('/api/control',{action:'resume'});let progressed;
 for(let i=0;i<100;i++){progressed=await second.state();if(progressed.statistics.tick>=tick+35)break;await delay(100);}
 assert.ok(progressed.statistics.tick>=tick+35,'restored trained world continues through delayed feedback');
 await second.post('/api/control',{action:'pause'});await second.stop();
 console.log(`Trained active-memory server checkpoint/restart, saved-model/settings precedence, inventories/bonds and continued delayed feedback passed (saved tick ${tick}).`);
}finally{await first?.kill();await second?.kill();}
