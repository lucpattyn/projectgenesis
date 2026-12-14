import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {Simulation} from '../simulation/simulation.js';
import {ReincarnationController} from '../simulation/reincarnation.js';
import {MORPHOLOGY_PROFILES} from '../simulation/adaptive-morphology.js';
import {pantrySnapshot,closedLoops} from '../simulation/food-pantries.js';
import {applyOverrides,digest} from './batch-manifest.mjs';
import {BatchObserver} from './batch-observer.mjs';
import {simulationStateDigest} from './batch-state.mjs';
import {messageSnapshot,validateMessaging} from '../simulation/local-messaging.js';
import {prepareResourcePolicies,resourcePolicySnapshot,validateResourcePolicy} from '../simulation/resource-policy.js';
import {experienceMemorySnapshot,validateExperienceMemory} from '../simulation/experience-memory.js';
import {validateDelivery} from '../simulation/pantry-delivery.js';
import {accountingSnapshot,strictAccounting,operatingDebt} from '../simulation/energy-accounting.js';

const sum=object=>Object.values(object??{}).reduce((a,b)=>a+b,0);
const deaths=sim=>sim.energyEconomics.deaths;
const stateHash=simulationStateDigest;
export function runJob(job,{onFinal}={}) {
  const started=performance.now(),cpuStart=process.threadCpuUsage?.(),observer=new BatchObserver();
  const sim=new Simulation();sim.stop();sim.headlessObservationMode=true;
  try {
    Object.assign(sim.config.bond.adaptiveMorphology,MORPHOLOGY_PROFILES[job.profile]);
    Object.assign(sim.config.bond.foodPantries,{enabled:true,adaptiveReuseEnabled:true,reliableReservesEnabled:true});
    sim.config.bond.organismHarvest.enabled=true;
    Object.assign(sim.config.bond.loopCirculation,{enabled:true,closureEnabled:true});
    sim.config.bond.reproductionRunway.enabled=false;
    applyOverrides(sim.config,job.overrides);
    const controller=new ReincarnationController({seed:job.seed,cycleTicks:job.cycleTicks,adaptiveMorphologyEnabled:true});
    controller.applyRecipe(sim,controller.chooseRecipe());sim.stop();
    validateMessaging(sim);
    validateDelivery(sim);
    validateExperienceMemory(sim);
    validateResourcePolicy(sim);prepareResourcePolicies(sim);
    const initialPolicies=resourcePolicySnapshot(sim);
    const initialConfig=structuredClone(sim.config),rows=[],cycles=[];
    const nurserySeen=new Set(),nurseryPending=[],handoverPending=[],experienceBornSeen=new Set(),experienceBornPending=[];
    const metrics={incomeByKind:{},expenseByKind:{},lossesByKind:{},allocationsByKind:{},
      bondTicks:0,totalDeaths:0,deathsByCause:{},starvationDeaths:0,ageDeaths:0,births:0,pantryFed:0,pantryBondFuel:0,
      operatingExpense:0,energyLoss:0,maxPantryResidual:0,maxCirculationResidual:0,maxCargoResidual:0,
      messagesSent:0,communicationCost:0,cargoCommitted:0,messageArrived:0,messageUseful:0,messageFulfilled:0,
      policyBirthInheritances:0,policyCycleInheritances:0,policyMutations:0,contactBanked:0,reserveContacts:0,wasteCaptured:0,wasteCaptureCost:0,
      experienceFeedback:0,experienceAdmitted:0,experienceOrdinaryAdmitted:0,experienceCost:0,experienceInherited:0,experienceShared:0,experienceChoices:0,experienceBiasedChoices:0,
      experienceCommittedBirths:0,experienceBirthSurvived50:0,experienceBirthDiedBefore50:0,experienceBirthCensored:0,
      experienceSquaredError:0,experienceMeanSquaredError:0,experienceAbandonedDeath:0,
      deliveryCriticalTicks:0,deliveryCriticalWithReachableStock:0,deliveryCriticalWithAdjacentStock:0,
      organismTicks:0,fastPantryFed:0,nurseryFood:0,nurseryBirths:0,nurserySurvived50:0,nurseryDiedBefore50:0,nurseryCensored:0,
      nurseryAfterParentDeath50:0,nurseryAfterAgeDeath50:0,nurseryHandoverCensored:0,nurseryMissingParent:0};
    let opening=pantrySnapshot(sim).stored??0,peakHeap=process.memoryUsage().heapUsed;
    function check() {
      if(strictAccounting(sim)) {
        assert.ok(Math.abs(accountingSnapshot(sim).reconciliationError)<1e-6,'Actor operating ledger does not reconcile');
        assert.ok(sim.organisms.every(m=>m.energy>=0&&operatingDebt(m)<1e-9),'Unpaid debt survived a tick boundary');
      }
      const e=experienceMemorySnapshot(sim),fee=sim.config.bond.experienceMemory.eventCost;
      if(e.mode!=='off'){
        assert.ok(Math.abs((e.recordCost??0)-(e.admitted??0)*fee)<1e-7,'Experience admission fee mismatch');
        assert.ok(Math.abs((e.sharingCost??0)-(e.shared??0)*fee)<1e-7,'Experience packet fee mismatch');
        assert.ok(Math.abs((e.inheritCost??0)-(e.inherited??0)*fee*e.inheritanceFraction)<1e-7,'Experience inheritance fee mismatch');
        assert.equal((e.admitted??0)-(e.feedback??0)-(e.abandonedDeath??0),e.pending,'Experience pending ledger mismatch');
        for(const m of sim.organisms){const memory=m.experienceMemory;if(!memory)continue;
          assert.ok(memory.pending.length<=8&&memory.localSamples>=0&&memory.localSamples<=255,'Unbounded experience memory');
          assert.ok(Number.isFinite(memory.confidence)&&memory.confidence>=0&&memory.confidence<=1,'Invalid confidence');
          assert.ok(memory.weights.length===4&&memory.weights.every(w=>Number.isFinite(w)&&Math.abs(w)<=1),'Invalid learned weights');
        }
      }
      const p=pantrySnapshot(sim),c=sim.loopCirculationStats;
      const msg=messageSnapshot(sim);metrics.maxCargoResidual=Math.max(metrics.maxCargoResidual,Math.abs(msg.residual));
      assert.ok(Math.abs(msg.residual)<1e-6,'Message cargo ledger mismatch');
      if(p.enabled) {
        const residual=opening+p.deposited-p.stored-p.memberDelivered-p.bondDelivered-p.transferLoss-p.spoiled-p.deathLost;
        metrics.maxPantryResidual=Math.max(metrics.maxPantryResidual,Math.abs(residual));
        assert.ok(Math.abs(residual)<1e-6,'Pantry ledger mismatch');
      }
      if(c) {
        const loss=c.delivered*(1/sim.config.bond.loopCirculation.efficiency-1)-c.loss;
        metrics.maxCirculationResidual=Math.max(metrics.maxCirculationResidual,Math.abs(loss));
        assert.ok(Math.abs(loss)<1e-6,'Circulation ledger mismatch');
      }
    }
    observer.observe(sim,0,closedLoops(sim));
    for(let elapsed=1;elapsed<=job.ticks;elapsed++) {
      const before={economy:structuredClone(Object.fromEntries(['income','expenses','losses','allocations'].map(k=>[k,sim.energyEconomics[k]]))),
        deaths:{...deaths(sim)},deathCount:sim.deaths,births:sim.births,pantry:{...sim.pantryStats},message:messageSnapshot(sim),policy:resourcePolicySnapshot(sim),harvest:{...sim.organismHarvestStats},waste:{...sim.wasteBasketStats},access:{...sim.reserveAccessStats},
        experience:experienceMemorySnapshot(sim),expenses:sum(sim.energyEconomics.expenses),loss:sum(sim.energyEconomics.losses),alive:observer.alive(sim)};
      sim.step();observer.noteDeaths(before.alive,observer.alive(sim));
      metrics.organismTicks+=before.alive.size;
      for(const child of sim.organisms)if(child.experienceBirthTick!==undefined&&!experienceBornSeen.has(child)){
        experienceBornSeen.add(child);experienceBornPending.push(child);
      }
      for(let i=experienceBornPending.length-1;i>=0;i--){const child=experienceBornPending[i];
        const outcome=!child.alive?'experienceBirthDiedBefore50':!sim.organisms.includes(child)?'experienceBirthCensored':child.age>=50?'experienceBirthSurvived50':null;
        if(outcome){metrics[outcome]++;experienceBornPending.splice(i,1);}
      }
      for(const child of sim.organisms)if(child.reserveNurseryBornTick!==undefined&&!nurserySeen.has(child)){
        nurserySeen.add(child);nurseryPending.push(child);
        const parent=sim.reserveNurseryCohort?.find(e=>e.child===child)?.parent;
        if(parent)handoverPending.push({child,parent,ended:null});else metrics.nurseryMissingParent++;
      }
      for(let i=handoverPending.length-1;i>=0;i--){const h=handoverPending[i];
        if(!h.child.alive){handoverPending.splice(i,1);continue;}
        if(!sim.organisms.includes(h.child)||(h.parent.alive&&!sim.organisms.includes(h.parent))){
          metrics.nurseryHandoverCensored++;handoverPending.splice(i,1);continue;
        }
        if(!h.parent.alive&&h.ended===null)h.ended=elapsed;
        if(h.ended!==null&&elapsed-h.ended>=50){
          const peers=[...sim.bonds.values()].filter(e=>!e.dormant&&(e.firstId===h.child.id||e.secondId===h.child.id))
            .map(e=>sim.organisms.find(m=>m.id===(e.firstId===h.child.id?e.secondId:e.firstId)))
            .filter(m=>m?.alive&&sim.areAdjacent(m,h.child));
          if(peers.length>=2){metrics.nurseryAfterParentDeath50++;
            if(h.parent.deathReason==='maximum age')metrics.nurseryAfterAgeDeath50++;
            handoverPending.splice(i,1);
          }
        }
      }
      for(let i=nurseryPending.length-1;i>=0;i--){const child=nurseryPending[i];
        const outcome=!child.alive?'nurseryDiedBefore50':!sim.organisms.includes(child)?'nurseryCensored':child.age>=50?'nurserySurvived50':null;
        if(outcome){metrics[outcome]++;nurseryPending.splice(i,1);}
      }
      assert.ok(sim.organisms.every(m=>Number.isFinite(m.energy)&&m.energy>=0),'Invalid organism energy');
      const p=sim.pantryStats??{};
      metrics.bondTicks+=sim.bonds.size;
      metrics.births+=sim.births-before.births;
      metrics.totalDeaths+=sim.deaths-before.deathCount;
      for(const [cause,count] of Object.entries(deaths(sim)))metrics.deathsByCause[cause]=(metrics.deathsByCause[cause]??0)+count-(before.deaths[cause]??0);
      metrics.starvationDeaths+=(deaths(sim)['energy exhaustion']??0)-(before.deaths['energy exhaustion']??0);
      metrics.ageDeaths+=(deaths(sim)['maximum age']??0)-(before.deaths['maximum age']??0);
      metrics.pantryFed+=(p.memberDelivered??0)-(before.pantry.memberDelivered??0);
      metrics.pantryBondFuel+=(p.bondDelivered??0)-(before.pantry.bondDelivered??0);
      for(const key of ['deliveryCriticalTicks','deliveryCriticalWithReachableStock','deliveryCriticalWithAdjacentStock'])
        metrics[key]+=(p[key]??0)-(before.pantry[key]??0);
      metrics.operatingExpense+=sum(sim.energyEconomics.expenses)-before.expenses;
      metrics.energyLoss+=sum(sim.energyEconomics.losses)-before.loss;
      for(const [category,target] of [['income','incomeByKind'],['expenses','expenseByKind'],['losses','lossesByKind'],['allocations','allocationsByKind']])
        for(const [key,value] of Object.entries(sim.energyEconomics[category]))
          metrics[target][key]=(metrics[target][key]??0)+value-(before.economy[category][key]??0);
      const msg=messageSnapshot(sim);
      for(const [metric,key] of Object.entries({messagesSent:'sent',communicationCost:'communicationCost',cargoCommitted:'committed',
        messageArrived:'arrived',messageUseful:'usefulConsumed',messageFulfilled:'fulfilled'}))metrics[metric]+=(msg[key]??0)-(before.message[key]??0);
      const genes=resourcePolicySnapshot(sim);
      metrics.policyBirthInheritances+=(genes.inherited??0)-(before.policy.inherited??0);
      metrics.policyMutations+=(genes.mutations??0)-(before.policy.mutations??0);
      metrics.contactBanked+=(sim.organismHarvestStats?.storedDelivered??0)-(before.harvest.storedDelivered??0);
      metrics.reserveContacts+=(sim.organismHarvestStats?.reserveContacts??0)-(before.harvest.reserveContacts??0);
      metrics.wasteCaptured+=(sim.wasteBasketStats?.captured??0)-(before.waste.captured??0);
      metrics.wasteCaptureCost+=(sim.wasteBasketStats?.captureCost??0)-(before.waste.captureCost??0);
      metrics.fastPantryFed+=(sim.reserveAccessStats?.fed??0)-(before.access.fed??0);
      metrics.nurseryFood+=(sim.reserveAccessStats?.nurseryFood??0)-(before.access.nurseryFood??0);
      metrics.nurseryBirths+=(sim.reserveAccessStats?.births??0)-(before.access.births??0);
      const experience=experienceMemorySnapshot(sim);
      for(const [metric,key] of Object.entries({experienceFeedback:'feedback',experienceAdmitted:'admitted',experienceOrdinaryAdmitted:'ordinaryAdmitted',experienceInherited:'inherited',
       experienceShared:'shared',experienceChoices:'choices',experienceBiasedChoices:'biasedChoices',experienceCommittedBirths:'committedBirths',experienceSquaredError:'squaredError',
       experienceMeanSquaredError:'meanSquaredError',experienceAbandonedDeath:'abandonedDeath'}))metrics[metric]+=(experience[key]??0)-(before.experience[key]??0);
      for(const key of ['recordCost','sharingCost','inheritCost'])metrics.experienceCost+=(experience[key]??0)-(before.experience[key]??0);
      observer.observe(sim,elapsed,closedLoops(sim));
      if(elapsed%job.sampleEvery===0||sim.simulationTicks===job.cycleTicks||elapsed===job.ticks) {
        check();peakHeap=Math.max(peakHeap,process.memoryUsage().heapUsed);
        rows.push({elapsed,cycle:controller.cycle,tick:sim.simulationTicks,population:sim.organisms.length,bonds:sim.bonds.size,
          bondTicks:metrics.bondTicks,starvationDeaths:metrics.starvationDeaths,births:metrics.births,
          messagesSent:metrics.messagesSent,messageUseful:metrics.messageUseful,communicationCost:metrics.communicationCost,
          resourcePolicies:genes,experienceMemory:experience,stateDigest:stateHash(sim,controller)});
      }
      if(elapsed<job.ticks&&sim.simulationTicks>=job.cycleTicks) {
        check();const outgoing=controller.score(sim),outgoingMessages=messageSnapshot(sim),outgoingPolicies=resourcePolicySnapshot(sim),outgoingExperience=experienceMemorySnapshot(sim);
        const outgoingAccounting=strictAccounting(sim)?accountingSnapshot(sim):null;
        controller.observe(sim);sim.stop();
        const incomingPolicies=resourcePolicySnapshot(sim);
        const incomingExperience=experienceMemorySnapshot(sim);
        metrics.experienceInherited+=incomingExperience.inherited??0;
        metrics.experienceCost+=(incomingExperience.inheritCost??0);
        metrics.policyCycleInheritances+=incomingPolicies.inherited??0;
        metrics.policyMutations+=incomingPolicies.mutations??0;
        cycles.push({elapsed,outgoing,messages:outgoingMessages,resourcePolicies:outgoingPolicies,incomingPolicies,outgoingExperience,incomingExperience,
          ...(outgoingAccounting?{energyAccounting:outgoingAccounting}:{}),
          carry:structuredClone(controller.lastCarry),recipe:structuredClone(controller.recipe)});
        opening=pantrySnapshot(sim).stored??0;
        // Carry preserves private observation IDs. Cycle removal is NOT counted
        // as physical death; observe the remapped surviving graph immediately.
        observer.observe(sim,elapsed,closedLoops(sim));
      }
    }
    check();
    assert.equal(nurserySeen.size,metrics.nurseryBirths,'Nursery birth observation mismatch');
    assert.equal(experienceBornSeen.size,metrics.experienceCommittedBirths,'Enacted memory birth observation mismatch');
    const outcome={...metrics,...observer.summary(),finalPopulation:sim.organisms.length,finalBonds:sim.bonds.size,
      finalCycle:controller.cycle,finalTick:sim.simulationTicks,initialConfig,finalConfig:structuredClone(sim.config),
      ...(strictAccounting(sim)?{finalEnergyAccounting:accountingSnapshot(sim)}:{}),
      rows,cycles,initialPolicies,finalExperienceMemory:experienceMemorySnapshot(sim),finalPolicies:resourcePolicySnapshot(sim),finalMessages:messageSnapshot(sim),finalPantry:pantrySnapshot(sim),finalHarvest:{...sim.organismHarvestStats},finalWaste:{...sim.wasteBasketStats},finalReserveAccess:{...sim.reserveAccessStats},
      nurseryPendingAtHorizon:nurseryPending.length,nurseryHandoverPendingAtHorizon:handoverPending.length,
      experienceBirthPendingAtHorizon:experienceBornPending.length,
      hungerPer1000:metrics.starvationDeaths/Math.max(1,metrics.organismTicks)*1000,finalStateDigest:stateHash(sim,controller)};
    const cpu=cpuStart?process.threadCpuUsage(cpuStart):null;
    onFinal?.(sim,controller); // Optional in-process verification hook; no worker message can supply code.
    return {outcome,outcomeDigest:digest(outcome),cost:{wallMs:performance.now()-started,
      threadCpuMs:cpu?(cpu.user+cpu.system)/1000:null,sampledPeakHeapBytes:Math.max(peakHeap,process.memoryUsage().heapUsed),
      note:'Thread CPU when available; sampled worker heap, not process RSS or electrical energy. Costs vary with contention.'}};
  } finally {sim.stop();}
}
