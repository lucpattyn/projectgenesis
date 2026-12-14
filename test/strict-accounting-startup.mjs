import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
const probe=createServer();probe.listen(0,'127.0.0.1');await once(probe,'listening');
const port=probe.address().port;await new Promise(resolve=>probe.close(resolve));
const bootstrap=`import {DEFAULT_CONFIG} from './server/simulation/config.js';DEFAULT_CONFIG.server.port=${port};DEFAULT_CONFIG.server.host='127.0.0.1';await import('./server/index.js');`;
const env={...Object.fromEntries(Object.entries(process.env).filter(([k])=>!k.startsWith('GENESIS_'))),GENESIS_ENERGY_ACCOUNTING:'strict'};
const child=spawn(process.execPath,['--env-file=config/demo-stable.env','--input-type=module','-e',bootstrap],
 {cwd:process.cwd(),env,stdio:['ignore','pipe','pipe'],windowsHide:true});
let logs='';child.stdout.on('data',c=>logs=(logs+c).slice(-2000));child.stderr.on('data',c=>logs=(logs+c).slice(-2000));
try {
 const base=`http://127.0.0.1:${port}`,deadline=Date.now()+15000;let state;
 while(Date.now()<deadline) {
  if(child.exitCode!==null)throw Error(`Strict server exited: ${logs}`);
  try {state=await(await fetch(base+'/api/state',{signal:AbortSignal.timeout(1000)})).json();break;}catch {await delay(50);}
 }
 assert.ok(state,logs);
 assert.equal(state.energyBudget.accountingMode,'strict');
 assert.equal(state.energeticEconomics.accounting.mode,'strict');
 assert.ok(Math.abs(state.energeticEconomics.accounting.reconciliationError)<1e-6);
 const viewer=await(await fetch(base+'/api/state?view=viewer')).json();
 assert.equal(viewer.energyBudget.accountingMode,'strict');
 const reset=await fetch(base+'/api/control',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'reset'})});await reset.body.cancel();
 const after=await(await fetch(base+'/api/state')).json();
 assert.equal(after.energyBudget.accountingMode,'strict');
 assert.equal(after.energyBudget.baseMoveCost,1);assert.equal(after.energyBudget.partialHarvest,false);
 assert.equal(after.guidedStructuralIntelligence.supportedDevelopment.enabled,false);
 assert.equal(after.bonding.experienceMemory.mode,'off');
 console.log('Strict server startup, viewer readout, reset persistence and unchanged prices/no support passed.');
} finally {
 if(child.exitCode===null)child.kill();
 if(child.exitCode===null)await Promise.race([once(child,'exit'),delay(3000)]);
}
