import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,readFile,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:net';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
const directory=await mkdtemp(join(tmpdir(),'genesis-daily-'));
const probe=createServer();probe.listen(0,'127.0.0.1');await once(probe,'listening');const port=probe.address().port;await new Promise(r=>probe.close(r));
const env={...Object.fromEntries(Object.entries(process.env).filter(([k])=>!k.startsWith('GENESIS_')&&!k.startsWith('OPENAI_'))),
 GENESIS_CHECKPOINT_PATH:join(directory,'state.json'),PORT:String(port),GENESIS_DAILY_AI:'0'};
const code=`import {DEFAULT_CONFIG} from './server/simulation/config.js';DEFAULT_CONFIG.server.port=${port};DEFAULT_CONFIG.server.host='127.0.0.1';await import('./server/index.js');process.on('message',m=>{if(m==='stop')process.emit('SIGTERM');});`;
const child=spawn(process.execPath,['--env-file=config/mac-lab.env','--input-type=module','-e',code],{env,windowsHide:true,stdio:['ignore','pipe','pipe','ipc']});
let logs='';child.stdout.on('data',b=>logs+=b);child.stderr.on('data',b=>logs+=b);
const url=`http://127.0.0.1:${port}`;
const state=async()=>{if(child.exitCode!==null)throw Error(logs);return(await fetch(url+'/api/state?view=viewer',{signal:AbortSignal.timeout(10000)})).json();};
const review=async args=>{
 const p=spawn(process.execPath,['--env-file=config/mac-lab.env','scripts/daily-ecosystem-review.mjs',...args],{env,windowsHide:true,stdio:['ignore','pipe','pipe']});
 let out='',err='';p.stdout.on('data',b=>out+=b);p.stderr.on('data',b=>err+=b);const [exit]=await once(p,'exit');assert.equal(exit,0,err);return out;
};
try {
 for(let i=0;i<200;i++){try{await state();break;}catch(e){if(i===199)throw e;await delay(50);}}
 const dry=JSON.parse(await review(['--dry-run']));assert.equal(dry.status,'offline');
 assert.equal((await readdir(join(directory,'daily-claims'))).length,0);
 await review([]);const proposal=JSON.parse(await readFile(join(directory,'daily-proposal.json'),'utf8'));
 assert.match(await review([]),/already attempted/);
 assert.equal((await readFile(join(directory,'daily-reviews.jsonl'),'utf8')).trim().split('\n').length,1);
 let snapshot;
 for(let i=0;i<100;i++){snapshot=await state();if(snapshot.reincarnation.pendingDailyProposal?.id===proposal.id)break;await delay(200);}
 assert.equal(snapshot.reincarnation.pendingDailyProposal.id,proposal.id);
 await fetch(url+'/api/settings',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({speed:50})});
 const deadline=Date.now()+120000;
 do {snapshot=await state();if(snapshot.reincarnation.currentRecipe.dailyProposalId===proposal.id)break;await delay(200);}while(Date.now()<deadline);
 assert.equal(snapshot.reincarnation.currentRecipe.dailyProposalId,proposal.id);
 for(const [key,value]of Object.entries(proposal.genes))assert.equal(snapshot.reincarnation.currentRecipe.labGenes[key],value);
 assert.equal(snapshot.reincarnation.lastDailyProposal.id,proposal.id);
 console.log('Daily program integration: isolated logs, dry run, once/day claim, offline proposal, server ingestion and real next-cycle application passed. No paid API request made.');
}finally{
 if(child.exitCode===null){child.send('stop');await Promise.race([once(child,'exit'),delay(15000,undefined,{ref:false}).then(()=>{child.kill();throw Error('Shutdown timeout');})]);}
}
