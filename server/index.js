import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import {gzip} from 'node:zlib';
import {promisify} from 'node:util';
import { readFile } from "node:fs/promises";
import { extname, join, normalize, resolve, dirname } from "node:path";
import {checkpointFingerprint,captureCheckpoint,restoreCheckpoint,checkpointWriter,loadCheckpoint} from './checkpoints.js';
import {viewerState} from './viewer-state.js';
import { DEFAULT_CONFIG } from "./simulation/config.js";
import { Simulation } from "./simulation/simulation.js";
import { ExperimentRunner } from "./experiments/experiment-runner.js";
import { GuidedImageTaskRunner } from "./experiments/guided-image-task-runner.js";
import { ReincarnationController } from "./simulation/reincarnation.js";
import { setMorphologyField, MORPHOLOGY_PROFILES } from "./simulation/adaptive-morphology.js";
import {validateMessaging} from './simulation/local-messaging.js';
import {validateResourcePolicy} from './simulation/resource-policy.js';
import {validateExperienceMemory} from './simulation/experience-memory.js';
import {validateDelivery} from './simulation/pantry-delivery.js';
import {validateAccounting} from './simulation/energy-accounting.js';
import {validationRunner} from './lab-validation-runner.mjs';
import {validateProposal} from './simulation/ecosystem-lab.js';
import {mkdir,appendFile,stat,rename} from 'node:fs/promises';

const serverSessionId = randomUUID();
const simulation = new Simulation(DEFAULT_CONFIG);
simulation.config.energeticEconomics.accountingMode=process.env.GENESIS_ENERGY_ACCOUNTING??'strict';
const adaptiveEnabled=process.env.GENESIS_ADAPTIVE_MORPHOLOGY !== '0';
const profileName=process.env.GENESIS_MORPHOLOGY_PROFILE??'adaptive-foraging';
if(adaptiveEnabled) {
  if(!MORPHOLOGY_PROFILES[profileName]) throw new Error(`Unknown morphology profile: ${profileName}`);
  Object.assign(simulation.config.bond.adaptiveMorphology,MORPHOLOGY_PROFILES[profileName],{
    fieldDemoEnabled:process.env.GENESIS_FIELD_DEMO===undefined?profileName==='renewing-colonies':process.env.GENESIS_FIELD_DEMO==='1'
  });
  if(process.env.GENESIS_RESOURCE_PATCHES!==undefined)simulation.config.bond.adaptiveMorphology.resourcePatchesEnabled=process.env.GENESIS_RESOURCE_PATCHES==='1';
  if(process.env.GENESIS_ALIGNED_BUDGETS!==undefined)simulation.config.bond.adaptiveMorphology.alignedBudgetsEnabled=process.env.GENESIS_ALIGNED_BUDGETS==='1';
  simulation.config.bond.organismHarvest.enabled=process.env.GENESIS_ORGANISM_HARVEST==='1';
  simulation.config.bond.organismHarvest.reserveCaptureEnabled=process.env.GENESIS_CONTACT_RESERVES==='1';
  simulation.config.bond.organismHarvest.wasteCaptureEnabled=process.env.GENESIS_WASTE_BASKETS==='1';
  simulation.config.bond.reserveAccess.fastFeedingEnabled=process.env.GENESIS_FAST_PANTRY==='1';
  simulation.config.bond.reserveAccess.nurseryEnabled=process.env.GENESIS_RESERVE_NURSERY==='1';
  simulation.config.bond.reserveAccess.peerConnectionsEnabled=process.env.GENESIS_NURSERY_PEERS==='1';
  simulation.config.bond.loopCirculation.enabled=process.env.GENESIS_LOOP_CIRCULATION==='1';
  simulation.config.bond.loopCirculation.closureEnabled=process.env.GENESIS_LOOP_CLOSURE==='1';
  simulation.config.bond.reproductionRunway.enabled=process.env.GENESIS_REPRODUCTION_RUNWAY==='1';
  simulation.config.bond.localMessaging.mode=process.env.GENESIS_LOCAL_MESSAGING??'reference';
  simulation.config.bond.localMessaging.positiveOnly=process.env.GENESIS_MESSAGE_POSITIVE_ONLY==='1';
  simulation.config.bond.resourcePolicy.mode=process.env.GENESIS_RESOURCE_POLICY??'off';
  simulation.config.bond.foodPantries.enabled=process.env.GENESIS_FOOD_PANTRIES!=='0';
  simulation.config.bond.foodPantries.reliableReservesEnabled=process.env.GENESIS_PANTRY_RESERVES!=='0';
  if(process.env.GENESIS_PANTRY_REUSE!==undefined)simulation.config.bond.foodPantries.adaptiveReuseEnabled=process.env.GENESIS_PANTRY_REUSE==='1';
  simulation.config.bond.foodPantries.deliveryPolicy=process.env.GENESIS_DELIVERY_POLICY??'legacy';
  if(process.env.GENESIS_PARTIAL_HARVEST!==undefined)
    simulation.config.ecology.partialHarvesting.enabled=process.env.GENESIS_PARTIAL_HARVEST==='1';
  if(process.env.GENESIS_MOVE_COST_MULTIPLIER!==undefined){
    const factor=Number(process.env.GENESIS_MOVE_COST_MULTIPLIER);
    if(!Number.isFinite(factor)||factor<.5||factor>1.5)throw new Error('Movement multiplier must be within 0.5–1.5');
    simulation.config.organism.moveCost*=factor;
  }
  if(process.env.GENESIS_REPRODUCTION_FOOD_UNITS!==undefined){
    const units=Number(process.env.GENESIS_REPRODUCTION_FOOD_UNITS);
    if(!Number.isFinite(units)||units<2||units>5)throw new Error('Reproduction food units must be within 2–5');
    simulation.config.ecology.reproductionFoodUnitsPerOrganism=units;
  }
}
Object.assign(simulation.config.bond.experienceMemory,{
 mode:process.env.GENESIS_EXPERIENCE_MEMORY??'off',
 inheritance:process.env.GENESIS_EXPERIENCE_INHERITANCE??'none',
 sharing:process.env.GENESIS_EXPERIENCE_SHARING==='1',
 ordinarySupportEnabled:process.env.GENESIS_EXPERIENCE_ORDINARY_SUPPORT==='1'
});
const reincarnation = new ReincarnationController({ cycleTicks: 1000,
  seed: Number(process.env.GENESIS_SEED??(adaptiveEnabled?160104:DEFAULT_CONFIG.universe.initialSeed)), enabled: true,
  adaptiveMorphologyEnabled: adaptiveEnabled });
reincarnation.autonomousLab=process.env.GENESIS_AUTONOMOUS_LAB==='1';
reincarnation.validatedLab=reincarnation.autonomousLab&&process.env.GENESIS_LAB_VALIDATION==='1';
reincarnation.ecosystemLab=reincarnation.validatedLab&&process.env.GENESIS_ECOSYSTEM_LAB==='1';
let labJournal=Promise.resolve();
const labDataDir=process.env.GENESIS_CHECKPOINT_PATH?dirname(resolve(process.env.GENESIS_CHECKPOINT_PATH)):resolve('data/mac-lab');
const journalPath=join(labDataDir,'cycles.jsonl');
function journalCycle() {
  if(!reincarnation.autonomousLab)return;
  const row={time:new Date().toISOString(),result:reincarnation.lastResult,carry:reincarnation.lastCarry,next:reincarnation.recipe};
  labJournal=labJournal.then(async()=>{
    await mkdir(labDataDir,{recursive:true});
    try {if((await stat(journalPath)).size>5_000_000)await rename(journalPath,journalPath+'.previous');}catch(error){if(error.code!=='ENOENT')throw error;}
    await appendFile(journalPath,JSON.stringify(row)+'\n');
  }).catch(error=>console.error('Cycle journal failed:',error.message));
}
const originalSimulationStep = simulation.step.bind(simulation);
simulation.stop();
const checkpointPath=process.env.GENESIS_CHECKPOINT_PATH?resolve(process.env.GENESIS_CHECKPOINT_PATH):null;
const checkpointInterval=Number(process.env.GENESIS_CHECKPOINT_INTERVAL_TICKS??250);
if(!Number.isSafeInteger(checkpointInterval)||checkpointInterval<1)throw new Error('Invalid checkpoint interval');
if(checkpointPath&&process.env.GENESIS_VISUAL_RELAY==='1')throw new Error('Checkpointing cannot be combined with the visual relay fixture');
const checkpointCode=checkpointPath?await checkpointFingerprint():null;
const checkpoints=checkpointPath?checkpointWriter(checkpointPath,checkpointCode):null;
let ticksSinceCheckpoint=0;
async function queueCheckpoint() {
  if(!checkpoints)return Promise.resolve();
  return checkpoints.save(captureCheckpoint(simulation,reincarnation,checkpointCode));
}
simulation.step = () => {
  originalSimulationStep();
  if(reincarnation.observe(simulation))journalCycle();
  if(checkpoints&&++ticksSinceCheckpoint>=checkpointInterval) {
    ticksSinceCheckpoint=0;
    queueCheckpoint().catch(error=>{
      checkpoints.status.lastError=error.message;
      console.error(`Checkpoint save failed: ${error.message}`);
    });
  }
};
const resumed=checkpointPath?await loadCheckpoint(checkpointPath,checkpointCode):null;
if(resumed) {
  restoreCheckpoint(simulation,reincarnation,resumed.state);
  delete resumed.state; // Retain only provenance, not a second frozen world in memory.
  console.log(`Resumed world from ${resumed.source}; checkpoint settings take precedence over startup presets.`);
} else reincarnation.applyRecipe(simulation, reincarnation.chooseRecipe());
// Recipe application enables the adaptive world; saved settings also take
// precedence. Validate the effective configuration, not the pre-recipe shell.
validateMessaging(simulation);
validateDelivery(simulation);
validateResourcePolicy(simulation);
validateExperienceMemory(simulation);
validateAccounting(simulation);
let dailyReading=false;
const dailyPoll=setInterval(async()=>{
 if(!reincarnation.ecosystemLab||dailyReading)return;dailyReading=true;
 try {
  const path=join(labDataDir,'daily-proposal.json');if((await stat(path)).size>16000)throw Error('Daily proposal too large');
  const proposal=validateProposal(JSON.parse(await readFile(path,'utf8')));
  if(proposal.id!==reincarnation.lastDailyProposal?.id&&proposal.id!==reincarnation.pendingDailyProposal?.id) {
   reincarnation.pendingDailyProposal=proposal;reincarnation.dailyReviewStatus='queued for next cycle';await queueCheckpoint();
  }
 }catch(error){if(error.code!=='ENOENT')reincarnation.dailyReviewStatus=error.message;}
 finally{dailyReading=false;}
},10000);dailyPoll.unref();
const labValidation=validationRunner(reincarnation,async result=>{
  console.log(`Lab evaluation ${result.id}: ${result.status}`);
  labJournal=labJournal.then(async()=>{
    const path=join(labDataDir,'evaluations.jsonl');
    await mkdir(labDataDir,{recursive:true});
    try{if((await stat(path)).size>5_000_000)await rename(path,path+'.previous');}catch(error){if(error.code!=='ENOENT')throw error;}
    await appendFile(path,JSON.stringify({time:new Date().toISOString(),...result})+'\n');
  }).catch(console.error);
  await labJournal;await queueCheckpoint();
});
if(reincarnation.autonomousLab) {
  simulation.tickIntervalMs=100; // Ten scheduling opportunities/sec, speed one.
  simulation.setSpeed(1);
  simulation.resume();
}
if(checkpoints)await queueCheckpoint();
simulation.start();
const publicDir = join(process.cwd(), "public");
const experimentRunner = new ExperimentRunner(join(process.cwd(), "data", "experiment-history.json"));
const guidedImageTaskRunner = new GuidedImageTaskRunner({ root: process.cwd() });

// Optional visual bridge for the isolated bonded-memory experiment. It is
// opt-in so normal Genesis ecology remains unchanged.
function configureVisualRelayDemo() {
  simulation.stop();
  simulation.setSeed(160120);
  simulation.stop();
  simulation.organisms = simulation.organisms.slice(0, 3);
  const [sender, relay, receiver] = simulation.organisms;
  const brain = (role) => {
    const source = role === "sender" ? "p19-input" : "p31-neighbor-state";
    return {
      nodes: [
        { id: source, kind: "sensor", prime: role === "sender" ? 19 : 31 },
        { id: "p13-persistence", kind: "persistent", prime: 13 },
        { id: "p19-output", kind: "effector", prime: 19 }
      ],
      edges: [
        { from: source, to: "p13-persistence", weight: 1 },
        { from: "p13-persistence", to: "p13-persistence", weight: 1 },
        { from: "p13-persistence", to: "p19-output", weight: 1 }
      ]
    };
  };
  for (const [organism, role, x] of [[sender, "sender", 10], [relay, "relay", 11], [receiver, "receiver", 12]]) {
    organism.x = x;
    organism.y = 10;
    organism.brain = brain(role);
    organism.energy = 1000;
  }
  const bond = (firstId, secondId) => ({
    firstId, secondId, strength: 1, reserve: 100, bondTrace: 1,
    componentCommitment: 1, topologyTrace: 0, topologyLastPulseTick: null,
    lastPulseTick: null, lastPulseEvent: "visual-relay-demo"
  });
  simulation.bonds.clear();
  simulation.bonds.set(simulation.bondKey(sender.id, relay.id), bond(sender.id, relay.id));
  simulation.bonds.set(simulation.bondKey(relay.id, receiver.id), bond(relay.id, receiver.id));
  simulation.world.addSignal(sender.x, sender.y, 255, 255);
  // Keep the diagnostic scene paused so the relay topology is inspectable, but
  // leave its timer allocated so the normal Resume control can play it.
  simulation.start();
  simulation.pause();
}

if (process.env.GENESIS_VISUAL_RELAY === "1") configureVisualRelayDemo();

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml"
};

function sendJson(response, statusCode, payload) {
  if (payload && typeof payload === "object" && payload.version !== undefined) {
    payload = { ...payload, serverSessionId };
  }
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  response.end(JSON.stringify(payload));
}

const gzipAsync=promisify(gzip);
function acceptsGzip(header='') {
  const entries=String(header).split(',').map(entry=>entry.trim().split(';'));
  const entry=entries.find(([name])=>name.trim().toLowerCase()==='gzip')
    ??entries.find(([name])=>name.trim()==='*');
  if(!entry)return false;
  const q=entry.slice(1).find(value=>value.trim().startsWith('q='));
  return !q||Number(q.trim().slice(2))>0;
}
async function sendState(request,response,payload) {
  const raw=Buffer.from(JSON.stringify({...payload,serverSessionId}));
  const compressed=acceptsGzip(request.headers['accept-encoding'])&&raw.length>=1024;
  const body=compressed?await gzipAsync(raw):raw;
  response.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',
    Vary:'Accept-Encoding','Content-Length':body.length,...(compressed?{'Content-Encoding':'gzip'}:{})});
  response.end(body);
}

async function readRequestBody(request) {
  const chunks = [];

  for await (const chunk of request) {
    chunks.push(chunk);
  }

  if (chunks.length === 0) {
    return {};
  }

  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

async function handleApi(request, response, url) {
  if (request.method === "GET" && url.pathname === "/api/state") {
    let state={...simulation.getSnapshot(),reincarnation:reincarnation.snapshot(simulation),
      persistence:checkpoints?{...checkpoints.status,resumedFrom:resumed?.source??null}:{enabled:false}};
    // Readout only; no new energy rule or actor-visible observation.
    state.energyBudget={accountingMode:simulation.config.energeticEconomics.accountingMode,baseMoveCost:simulation.config.organism.moveCost,
      foodUnitsPerOrganism:simulation.config.ecology.reproductionFoodUnitsPerOrganism,
      partialHarvest:Boolean(simulation.config.ecology.partialHarvesting.enabled)};
    if(checkpoints)state.telemetry={...state.telemetry,storage:'Bounded telemetry included in periodic world checkpoints; not a full replay log.'};
    if(url.searchParams.get('view')==='viewer')state=viewerState(state,Number(url.searchParams.get('selected')));
    await sendState(request,response,state);
    return true;
  }

  if (request.method === "GET" && url.pathname === "/api/experiments") {
    sendJson(response, 200, experimentRunner.snapshot());
    return true;
  }

  if (request.method === "POST" && url.pathname === "/api/experiments") {
    const body = await readRequestBody(request);
    try {
      const snapshot = body.action === "cancel"
        ? experimentRunner.cancel()
        : await experimentRunner.start(body);
      sendJson(response, 200, snapshot);
    } catch (error) {
      sendJson(response, 400, { error: error instanceof Error ? error.message : "Unable to run experiment." });
    }
    return true;
  }

  if (request.method === "POST" && url.pathname === "/api/control") {
    const body = await readRequestBody(request);

    switch (body.action) {
      case "pause":
        simulation.pause();
        break;
      case "resume":
        simulation.resume();
        break;
      case "toggle":
        simulation.togglePause();
        break;
      case "step":
        simulation.step();
        break;
      case "reset":
        simulation.reset();
        break;
      case "randomize":
        simulation.randomize();
        break;
      default:
        sendJson(response, 400, { error: "Unknown control action." });
        return true;
    }

    sendJson(response, 200, simulation.getSnapshot());
    return true;
  }

  if (request.method === "POST" && url.pathname === "/api/settings") {
    const body = await readRequestBody(request);

    if (body.speed !== undefined) {
      simulation.setSpeed(body.speed);
    }

    if (body.foodGrowthRate !== undefined) {
      simulation.setFoodGrowthRate(body.foodGrowthRate);
    }

    if (body.foodTargetDensity !== undefined) {
      simulation.setFoodTargetDensity(body.foodTargetDensity);
    }

    if (body.mutationRate !== undefined) {
      simulation.setMutationRate(body.mutationRate);
    }

    if (body.signalEmissionCost !== undefined) {
      simulation.setSignalEmissionCost(body.signalEmissionCost);
    }

    if (body.initialPopulation !== undefined) {
      simulation.setInitialPopulation(body.initialPopulation);
    }

    if (body.gridEnabled !== undefined) {
      simulation.setGridEnabled(body.gridEnabled);
    }

    if (body.facetTrailEnabled !== undefined) {
      simulation.setFacetTrailEnabled(body.facetTrailEnabled);
    }

    if (body.environmentMemoryVisualizationEnabled !== undefined) {
      simulation.setEnvironmentMemoryVisualizationEnabled(body.environmentMemoryVisualizationEnabled);
    }

    if (body.collectiveMemoryEnabled !== undefined) {
      simulation.setCollectiveMemoryEnabled(body.collectiveMemoryEnabled);
    }

    if (body.guidedStructuralIntelligenceEnabled !== undefined) {
      simulation.setGuidedStructuralIntelligenceEnabled(body.guidedStructuralIntelligenceEnabled);
    }

    if (body.guidedSupportedDevelopmentEnabled !== undefined) {
      simulation.setGuidedSupportedDevelopmentEnabled(body.guidedSupportedDevelopmentEnabled);
    }

    if (body.guidedUnconditionalSupportEnabled !== undefined) {
      simulation.config.guidedStructuralIntelligence.supportedDevelopment.unconditionalSupportEnabled = Boolean(body.guidedUnconditionalSupportEnabled);
    }

    if (body.guidedMovementSuppressionEnabled !== undefined) {
      simulation.config.guidedStructuralIntelligence.supportedDevelopment.suppressMovement = Boolean(body.guidedMovementSuppressionEnabled);
    }

    if (body.resourceFundedSurvivalEnabled !== undefined) {
      simulation.config.bond.resourceFundedSurvival.enabled = Boolean(body.resourceFundedSurvivalEnabled);
    }

    if (body.courierEnabled !== undefined) {
      simulation.setCourierEnabled(body.courierEnabled);
    }

    if (body.universeSeed !== undefined) {
      simulation.setSeed(body.universeSeed);
    }

    if (body.worldNumber !== undefined) {
      try {
        simulation.setWorldNumber(body.worldNumber);
      } catch (error) {
        sendJson(response, 400, {
          error: error instanceof Error ? error.message : "Invalid world recipe."
        });
        return true;
      }
    }

    if (body.founderGenome !== undefined) {
      try {
        simulation.setFounderGenome(body.founderGenome);
      } catch (error) {
        sendJson(response, 400, {
          error: error instanceof Error ? error.message : "Invalid founder genome."
        });
        return true;
      }
    }

    if (body.fireEnabled !== undefined || body.fireIgnitionRate !== undefined || body.fireSpreadChance !== undefined || body.fireDuration !== undefined) {
      simulation.setFireSettings(body);
    }

    sendJson(response, 200, simulation.getSnapshot());
    return true;
  }

  if (request.method === "GET" && url.pathname === "/api/guided-task") {
    sendJson(response, 200, await guidedImageTaskRunner.load());
    return true;
  }

  if (request.method === "POST" && url.pathname === "/api/guided-task") {
    const body = await readRequestBody(request);
    try {
      const result = body.action === "start"
        ? await guidedImageTaskRunner.start(body)
        : body.action === "stop" ? guidedImageTaskRunner.stop() : await guidedImageTaskRunner.load();
      sendJson(response, 200, result);
    } catch (error) {
      sendJson(response, 400, { error: error instanceof Error ? error.message : "Unable to control guided task." });
    }
    return true;
  }

  if (request.method === "POST" && url.pathname === "/api/guided-input") {
    const body = await readRequestBody(request);
    try {
      if (body.pattern) simulation.setGuidedPattern(body.pattern);
      if (body.grid) simulation.setGuidedGrid(body.grid, body.source ?? "uploaded");
      if (body.enabled !== undefined) simulation.setGuidedStructuralIntelligenceEnabled(body.enabled);
      sendJson(response, 200, simulation.getSnapshot());
    } catch (error) {
      sendJson(response, 400, { error: error instanceof Error ? error.message : "Invalid guided input." });
    }
    return true;
  }

  if (request.method === 'POST' && url.pathname === '/api/environment-field') {
    try {
      const body=await readRequestBody(request);
      setMorphologyField(simulation,body.reward,body.danger,body.source??'uploaded');
      sendJson(response,200,simulation.getSnapshot());
    } catch(error) { sendJson(response,400,{error:error.message}); }
    return true;
  }
  sendJson(response, 404, { error: "API route not found." });
  return true;
}

async function serveStatic(request, response, url) {
  const requestedPath = url.pathname === "/" ? "/index.html" : url.pathname;
  const filePath = normalize(join(publicDir, requestedPath));

  if (!filePath.startsWith(publicDir)) {
    sendJson(response, 403, { error: "Forbidden path." });
    return;
  }

  try {
    const fileContents = await readFile(filePath);
    const contentType = MIME_TYPES[extname(filePath)] ?? "application/octet-stream";
    response.writeHead(200, {
      "Content-Type": contentType,
      "Cache-Control": "no-store"
    });
    response.end(fileContents);
  } catch (error) {
    sendJson(response, 404, { error: "File not found." });
  }
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`);

  try {
    if (url.pathname.startsWith("/api/")) {
      await handleApi(request, response, url);
      return;
    }

    await serveStatic(request, response, url);
  } catch (error) {
    sendJson(response, 500, {
      error: "Internal server error.",
      detail: error instanceof Error ? error.message : "Unknown error."
    });
  }
});

let shuttingDown=false;
async function shutdown() {
  if(shuttingDown)return;shuttingDown=true;simulation.stop();
  clearInterval(dailyPoll);
  await labValidation.stop();
  const closed=new Promise(resolve=>server.close(resolve));
  server.closeAllConnections();
  try {
    await labJournal;
    await queueCheckpoint();if(checkpoints)await checkpoints.flush();
    await closed;process.exit(0);
  } catch(error){console.error(`Final checkpoint failed: ${error.message}`);process.exit(1);}
}
process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);

server.listen(DEFAULT_CONFIG.server.port, DEFAULT_CONFIG.server.host, () => {
  console.log(
    `Project Genesis Phase 3 server running at http://${DEFAULT_CONFIG.server.host}:${DEFAULT_CONFIG.server.port}`
  );
});
