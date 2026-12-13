// Isolated reproduction of existing accounting assumptions, NOT fixes or
// ecological survival trials. No user world is read or changed.
import {Simulation} from '../server/simulation/simulation.js';
import {setMorphologyField,applyMorphologyEnvironment} from '../server/simulation/adaptive-morphology.js';
const sim=new Simulation();sim.stop();const member=sim.organisms[0];
sim.getStrongestFacetForMember=()=>({key:'isolated-audit',strength:1});
const opening=member.energy,capital=sim.applyFacetHarvestAdvantage(member,20);
console.log(JSON.stringify({case:'existing-capital-grant',meal:20,capitalGranted:capital,bodyDebited:opening-member.energy,
 note:'Declared harvest-bonus rule, not a conservative transfer from the eater'}));
sim.config.bond.adaptiveMorphology.enabled=true;
sim.morphologyStats={fieldIncome:0,dangerCost:0};
setMorphologyField(sim,[[1,1],[1,1]],[[0,0],[0,0]],'isolated-debt-audit');
sim.morphologyStock=[[.8,.8],[.8,.8]];member.x=1;member.y=1;member.energy=-.5;
member.finishAct({energyFlow:{income:{},expenses:{},losses:{capacityOverflow:0}}},sim.config.organism);
applyMorphologyEnvironment(sim,member);
console.log(JSON.stringify({case:'existing-negative-clamp',bodyBeforeClamp:-.5,laterFieldIncome:.8,actualAfter:member.energy,
 netIfSameTickDebtWereRetained:.3,note:'Requested operating costs and actually debited energy differ at zero'}));
sim.stop();process.exit(0);
