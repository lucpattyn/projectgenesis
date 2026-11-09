import {captureCheckpoint,decodeCheckpoint} from '../checkpoints.js';
import {digest} from './batch-manifest.mjs';

// V8's wire bytes can differ for equal values (e.g. integer/double storage after
// JIT warmup). Compare a typed graph representation, preserving aliases and
// collection/object iteration order, not opaque serializer bytes.
export function graphState(value) {
  const seen=new Map();
  function walk(item) {
    if(item===undefined)return ['undefined'];
    if(typeof item==='bigint')return ['bigint',String(item)];
    if(typeof item==='number')return ['number',Number.isNaN(item)?'NaN':item===Infinity?'Infinity':item===-Infinity?'-Infinity':Object.is(item,-0)?'-0':item];
    if(item===null||typeof item!=='object')return [typeof item,item];
    if(seen.has(item))return ['ref',seen.get(item)];
    const id=seen.size;seen.set(item,id);
    if(item instanceof Map)return ['map',id,[...item].map(([k,v])=>[walk(k),walk(v)])];
    if(item instanceof Set)return ['set',id,[...item].map(walk)];
    if(Array.isArray(item))return ['array',id,Array.from({length:item.length},(_,i)=>Object.hasOwn(item,i)?walk(item[i]):['hole'])];
    return ['object',id,Object.entries(item).map(([key,v])=>[key,walk(v)])];
  }
  return walk(value);
}
export function simulationStateDigest(sim,controller) {
  const state=decodeCheckpoint(captureCheckpoint(sim,controller,'batch-observation'),'batch-observation');
  return digest(graphState(state));
}
