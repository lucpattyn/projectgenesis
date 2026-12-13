import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {digest,jobsFor} from '../server/experiments/batch-manifest.mjs';
for(const directory of process.argv.slice(2)){
 const batch=JSON.parse(await readFile(join(directory,'batch.json'),'utf8'));
 assert.equal(digest(batch.manifest),batch.manifestHash);
 const planned=jobsFor(batch.manifest,batch.requestedBlocks),byId=new Map(planned.map(j=>[j.id,j]));
 let completed=0,failed=0;
 for(const name of (await readdir(join(directory,'runs'))).filter(n=>n.endsWith('.json'))){
  const record=JSON.parse(await readFile(join(directory,'runs',name),'utf8')),{recordDigest,...body}=record;
  assert.equal(digest(body),recordDigest,'record digest');assert.equal(record.sourceHash,batch.sourceHash);
  assert.equal(record.manifestHash,batch.manifestHash);assert.deepEqual(record.job,byId.get(record.job.id));
  if(record.status==='completed'){assert.equal(digest(record.outcome),record.outcomeDigest);completed++;}
  else {assert.equal(record.status,'failed');failed++;}
 }
 console.log(JSON.stringify({directory,sourceHash:batch.sourceHash,completed,failed,missing:planned.length-completed-failed,audit:'passed'}));
}
