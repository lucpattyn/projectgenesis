import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {request} from 'node:http';
import {once} from 'node:events';
import {mkdtemp,readFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {setTimeout as delay} from 'node:timers/promises';

const directory=await mkdtemp(join(tmpdir(),'genesis-persistent-server-')),checkpoint=join(directory,'world.json');
const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>!key.startsWith('GENESIS_')));
async function launch(extra={}) {
  const probe=createServer();probe.listen(0,'127.0.0.1');await once(probe,'listening');
  const port=probe.address().port;await new Promise(resolve=>probe.close(resolve));
  const bootstrap=`import {DEFAULT_CONFIG} from './server/simulation/config.js';
    DEFAULT_CONFIG.server.port=${port};DEFAULT_CONFIG.server.host='127.0.0.1';
    await import('./server/index.js');
    process.on('message',message=>{if(message==='checkpoint-shutdown')process.emit('SIGTERM');});`;
  const child=spawn(process.execPath,['--env-file=config/demo-stable.env','--input-type=module','-e',bootstrap],
    {cwd:process.cwd(),env:{...env,GENESIS_CHECKPOINT_PATH:checkpoint,GENESIS_CHECKPOINT_INTERVAL_TICKS:'2',...extra},
      stdio:['ignore','pipe','pipe','ipc'],windowsHide:true});
  let logs='';child.stdout.on('data',c=>logs+=c);child.stderr.on('data',c=>logs+=c);
  const base=`http://127.0.0.1:${port}`;
  const stop=async()=>{
    if(child.exitCode!==null)return;
    const ended=once(child,'exit');child.send('checkpoint-shutdown');
    const result=await Promise.race([ended,delay(10000).then(()=>{throw new Error('Shutdown timed out');})]);
    assert.equal(result[0],0,logs);
  };
  try {
    for(let i=0;i<100;i++) {
      if(child.exitCode!==null)throw new Error(logs);
      try {const response=await fetch(`${base}/api/state`);if(response.ok)return {child,base,stop,logs:()=>logs};}
      catch {}await delay(100);
    }
    throw new Error(`Startup timed out: ${logs}`);
  } catch(error){if(child.exitCode===null)child.kill();throw error;}
}
function rawGet(url,encoding) {
  return new Promise((resolve,reject)=>{
    const req=request(url,{headers:{'Accept-Encoding':encoding}},res=>{
      const chunks=[];res.on('data',c=>chunks.push(c));res.on('end',()=>resolve({headers:res.headers,bytes:Buffer.concat(chunks)}));
    });req.on('error',reject);req.end();
  });
}
const first=await launch();let second;
try {
  await delay(1000);
  const paused=await (await fetch(`${first.base}/api/control`,{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({action:'pause'})})).json();
  assert.equal(paused.controls.paused,true);
  const id=paused.organisms.at(-1).id;
  const compact=await rawGet(`${first.base}/api/state?view=viewer&selected=${id}`,'gzip');
  assert.equal(compact.headers['content-encoding'],'gzip');
  assert.equal(compact.headers.vary,'Accept-Encoding');
  const viewer=JSON.parse(gunzipSync(compact.bytes));
  assert.equal(viewer.projection.selectedOrganismId,id);
  assert.equal(viewer.organisms.filter(m=>m.brain).length,1);
  assert.deepEqual(viewer.world,paused.world);
  const plain=await rawGet(`${first.base}/api/state?view=viewer`,'gzip;q=0, *;q=1');
  assert.equal(plain.headers['content-encoding'],undefined,'explicit gzip refusal must win over wildcard');
  const full=await (await fetch(`${first.base}/api/state`)).json();
  assert.equal(full.projection,undefined);assert.ok(full.organisms.every(m=>m.brain));
  assert.ok(JSON.parse(await readFile(checkpoint,'utf8')).sha256);
  await first.stop();
  second=await launch({GENESIS_SEED:'999',GENESIS_REPRODUCTION_RUNWAY:'1'});
  const resumed=await (await fetch(`${second.base}/api/state`)).json();
  assert.equal(resumed.persistence.enabled,true);assert.equal(resumed.persistence.resumedFrom,checkpoint);
  assert.equal(resumed.controls.paused,true);
  assert.equal(resumed.bonding.reproductionRunway.enabled,false,'saved settings, not environment overrides');
  for(const key of ['world','organisms','bonds','facets','settings','reincarnation'])assert.deepEqual(resumed[key],full[key],`restart changed ${key}`);
  assert.notEqual(resumed.serverSessionId,full.serverSessionId);
  await second.stop();
  await writeFile(checkpoint,'broken');await writeFile(`${checkpoint}.previous`,'broken');
  await assert.rejects(launch(),/Cannot resume checkpoint/,'requested corrupt resume must fail, not seed fresh');
  console.log('Persistent server: periodic save, graceful restart, saved presets, selected viewer, gzip negotiation and fail-closed startup passed.');
} finally {
  for(const live of [first,second])if(live?.child.exitCode===null)live.child.kill();
}
