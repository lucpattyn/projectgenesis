import {readFile,readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {selectMemoryCandidate} from '../server/experiments/experience-selection.mjs';
const directory=process.argv[2];if(!directory)throw new Error('Pass final commitment-screen directory');
const batch=JSON.parse(await readFile(join(directory,'batch.json'),'utf8'));
if(batch.manifest.id!=='experience-commitment-screen-2026-12-13')throw new Error('Not the final frozen screen');
const records=[];
for(const name of (await readdir(join(directory,'runs'))).filter(n=>n.endsWith('.json')))
 records.push(JSON.parse(await readFile(join(directory,'runs',name),'utf8')));
console.log(JSON.stringify(selectMemoryCandidate(records.filter(r=>r.job.block==='screening'),
 batch.manifest.seedBlocks.screening,batch.manifest.treatments.map(t=>t.id)),null,2));
