import {parentPort,workerData} from 'node:worker_threads';
import {evaluatePair} from './lab-evaluator.mjs';
const pairs=[];
for(const seed of workerData.seeds)pairs.push(await evaluatePair(workerData,seed));
parentPort.postMessage(pairs);
