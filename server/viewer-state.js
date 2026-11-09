// Preserve the full research endpoint; the browser needs one inspected brain,
// not every brain and every retained diagnostic history on each poll.
const visibleKeys=['id','x','y','direction','energy','age','generation','lineageId','parentId','color',
  'signalOutput','guidedResponseTrace','collectiveStrideActive','collectiveTransportActive','satietyMigrationActive',
  'foodPantry','courierReport','courierMemory'];
const clip=(value,limit=12)=>{
  if(Array.isArray(value))return value.slice(-limit).map(item=>clip(item,limit));
  if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,clip(v,limit)]));
  return value;
};
export function viewerState(snapshot,selectedId=null) {
  const selected=snapshot.organisms.find(m=>m.id===selectedId)??snapshot.organisms[0];
  return {...snapshot,
    projection:{kind:'viewer',selectedOrganismId:selected?.id??null,diagnosticLimit:12,timeSeriesLimit:60},
    organisms:snapshot.organisms.map(m=>m===selected?m:{...Object.fromEntries(visibleKeys.map(key=>[key,m[key]])),
      capabilities:m.capabilities.map(({prime,power})=>({prime,power}))}),
    energyLogistics:{...snapshot.energyLogistics,timeSeries:snapshot.energyLogistics.timeSeries.slice(-60),
      starvationDiagnostics:snapshot.energyLogistics.starvationDiagnostics.slice(-12)},
    energeticEconomics:clip(snapshot.energeticEconomics),
    collectiveWork:clip(snapshot.collectiveWork),
    autonomousFacetBudding:clip(snapshot.autonomousFacetBudding),
    environmentMemory:clip(snapshot.environmentMemory),
    reincarnation:clip(snapshot.reincarnation)
  };
}
