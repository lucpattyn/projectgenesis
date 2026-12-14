import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {once} from 'node:events';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
const directory=await mkdtemp(join(tmpdir(),'genesis-validated-'));
async function launch() {
 const probe=createServer();probe.listen(0,'127.0.0.1');await once(probe,'listening');
 const port=probe.address().port;await new Promise(r=>probe.close(r));
 const code=`import {DEFAULT_CONFIG} from './server/simulation/config.js';DEFAULT_CONFIG.server.port=${port};DEFAULT_CONFIG.server.host='127.0.0.1';await import('./server/index.js');process.on('message',m=>{if(m==='stop')process.emit('SIGTERM');});`;
 const env={...Object.fromEntries(Object.entries(process.env).filter(([k])=>!k.startsWith('GENESIS_'))),
  GENESIS_CHECKPOINT_PATH:join(directory,'state.json')};
 const child=spawn(process.execPath,['--env-file=config/mac-lab.env','--input-type=module','-e',code],{env,windowsHide:true,stdio:['ignore','pipe','pipe','ipc']});
 let logs='';child.stdout.on('data',c=>logs+=c);child.stderr.on('data',c=>logs+=c);
 const base=`http://127.0.0.1:${port}`;
 const get=async()=>{if(child.exitCode!==null)throw Error(logs);return (await fetch(base+'/api/state?view=viewer',{signal:AbortSignal.timeout(10000)})).json();};
 for(let i=0;i<200;i++){try{await get();break;}catch(error){if(child.exitCode!==null||i===199)throw error;await delay(50);}}
 return {child,base,get,async stop(){if(child.exitCode===null){child.send('stop');await Promise.race([once(child,'exit'),delay(15000).then(()=>{child.kill();throw Error('Shutdown timed out');})]);}}};
}
let app=await launch();
try {
 await fetch(app.base+'/api/settings',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({speed:50})});
 const deadline=Date.now()+120000;let state;
 do {state=await app.get();if(state.reincarnation.cycle>=1)break;await delay(200);}while(Date.now()<deadline);
 assert.ok(state.reincarnation.cycle>=1,'Expected a completed live cycle');
 assert.ok(state.reincarnation.validation.queue.length>0,'Cycle should enqueue validation');
 const id=state.reincarnation.validation.queue[0].id;
 await fetch(app.base+'/api/settings',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({speed:1})});
 await delay(1500);state=await app.get();assert.equal(state.reincarnation.validation.lastError,undefined,'Background worker must start without inherited CLI-flag errors');
 await app.stop();app=await launch();
 const restored=await app.get();assert.ok(restored.reincarnation.validation.queue.some(j=>j.id===id));
 assert.equal(restored.energyBudget.accountingMode,'strict');
 console.log('Real lab HTTP cycle enqueue, in-flight worker shutdown, durable pending evaluation and restart passed.');
}finally{await app.stop();}
