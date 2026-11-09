// Read-only graph observation, apart from private stable IDs ignored by physics.
// No routing, rewards, member selection or topology changes are made here.
export class BatchObserver {
  constructor(){this.nextMember=1;this.nextEdge=1;this.nextLineage=1;this.active=[];this.dead=new Set();
    this.metrics={longestLineageTicks:0,lineagesStarted:0,lineagesEnded:0,founderReplacements:0,
      lineagesOutlivingFounders:0,longestEdgeTicks:0,longestMotifTicks:0};
    this.edges=new Map();this.motifs=new Map();this.examples=[];}
  tag(sim) {
    for(const m of sim.organisms)m.batchObservationId??=this.nextMember++;
    for(const edge of sim.bonds.values())edge.batchObservationId??=this.nextEdge++;
  }
  alive(sim){this.tag(sim);return new Set(sim.organisms.filter(m=>m.alive).map(m=>m.batchObservationId));}
  noteDeaths(before,after){for(const id of before)if(!after.has(id))this.dead.add(id);}
  groups(sim) {
    this.tag(sim);
    const members=new Map(sim.organisms.filter(m=>m.alive).map(m=>[m.id,m])),adj=new Map();
    for(const edge of sim.bonds.values()) {
      const a=members.get(edge.firstId),b=members.get(edge.secondId);
      if(!a||!b||edge.dormant||!sim.areAdjacent(a,b))continue;
      for(const [x,y] of [[a,b],[b,a]]){if(!adj.has(x.id))adj.set(x.id,[]);adj.get(x.id).push({id:y.id,edge:edge.batchObservationId});}
    }
    const visited=new Set(),groups=[];
    for(const first of adj.keys()) {
      if(visited.has(first))continue;
      const queue=[first],ids=new Set(),edges=new Set();visited.add(first);
      for(let i=0;i<queue.length;i++) {
        ids.add(members.get(queue[i]).batchObservationId);
        for(const next of adj.get(queue[i])??[]) {
          edges.add(next.edge);if(!visited.has(next.id)){visited.add(next.id);queue.push(next.id);}
        }
      }
      if(ids.size>=3)groups.push({ids,edges});
    }
    return groups;
  }
  observe(sim,elapsed,loops=[]) {
    const groups=this.groups(sim),previous=this.active,index=new Map();
    for(const prior of previous)for(const edge of prior.edges){if(!index.has(edge))index.set(edge,new Set());index.get(edge).add(prior);}
    const matches=groups.map(group=>{
      const candidates=new Set([...group.edges].flatMap(edge=>[...(index.get(edge)??[])]));
      return [...candidates].filter(prior=>{
        const shared=[...group.ids].filter(id=>prior.ids.has(id)).length;
        return shared/(group.ids.size+prior.ids.size-shared)>=.5;
      });
    });
    const counts=new Map();for(const list of matches)for(const prior of list)counts.set(prior,(counts.get(prior)??0)+1);
    const continuing=new Set();this.active=groups.map((group,i)=>{
      let record;
      if(matches[i].length===1&&counts.get(matches[i][0])===1){record=matches[i][0];continuing.add(record);}
      else {record={id:this.nextLineage++,first:elapsed,founders:new Set(group.ids),replacement:false,outlived:false};this.metrics.lineagesStarted++;}
      Object.assign(record,group);
      const lifetime=elapsed-record.first+1;
      this.metrics.longestLineageTicks=Math.max(this.metrics.longestLineageTicks,lifetime);
      if(!record.replacement&&![...record.founders].some(id=>group.ids.has(id))) {
        record.replacement=true;this.metrics.founderReplacements++;
      }
      if(!record.outlived&&[...record.founders].every(id=>this.dead.has(id))) {
        record.outlived=true;this.metrics.lineagesOutlivingFounders++;
        this.examples.push({lineage:record.id,first:record.first,foundersDeadBy:elapsed,lifetime});
        if(this.examples.length>20)this.examples.shift();
      }
      return record;
    });
    this.metrics.lineagesEnded+=previous.filter(prior=>!continuing.has(prior)).length;
    const edgeIds=new Set([...sim.bonds.values()].map(edge=>edge.batchObservationId));
    const motifIds=new Set(loops.map(loop=>loop.memberIds.map((id,i)=>sim.bonds.get(sim.bondKey(id,loop.memberIds[(i+1)%loop.memberIds.length])).batchObservationId).sort((a,b)=>a-b).join(':')));
    for(const [present,tracked,metric] of [[edgeIds,this.edges,'longestEdgeTicks'],[motifIds,this.motifs,'longestMotifTicks']]) {
      for(const id of present) {
        if(!tracked.has(id))tracked.set(id,elapsed);
        this.metrics[metric]=Math.max(this.metrics[metric],elapsed-tracked.get(id)+1);
      }
      for(const id of tracked.keys())if(!present.has(id))tracked.delete(id);
    }
  }
  summary(){return {...this.metrics,activeLineages:this.active.length,outlivingExamples:this.examples,
    definition:'Adjacent non-dormant components >=3; unambiguous 1:1 continuation, shared edge and member Jaccard >=0.5. Lifetime is right-censored at run end; actual founder deaths exclude cycle removal.'};}
}
