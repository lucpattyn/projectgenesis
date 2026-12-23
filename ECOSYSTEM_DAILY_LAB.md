# Ecosystem experiments and daily review

Deploy branch **`codex/ecosystem-daily-lab`** using [Mac setup](MAC_LAB_DEPLOYMENT.md).

## Why the previous version looked repetitive

It changed only reshape sensitivity and edge-flow rate, usually relative to the same parent. Environmental budgets were fixed, directional learning was disabled by the inherited profile, and matched tests could reject every candidate. Mutation occurred, but its search space and visual effect were narrow. This version expands experiments; it does not claim a newly proven intelligence or guaranteed survival improvement.

## What changes now

Each 1,000-tick cycle perturbs three distinct axes among eight bounded traits: reshape threshold, direct edge sharing, maximum degree (2–6), useful-loop closure bias, pantry throughput, field-harvest routing, directional learning, and stock sensing. These alter existing local rules; they do not draw or reward predefined triangles/stars. Low degree tends to permit chains/rings, while greater degree permits more branching; no particular shape or successful outcome is guaranteed.

The degree limit constrains new connections; existing carried bonds are not destroyed merely to fit a lower limit. Daily proposals can override more than three traits, and an identical-trait proposal is effectively a control rather than a novel mutation.

World conditions rotate separately:

| Habitat | Resource field | Food growth/attempts | Field energy budget/tick | Gates |
|---|---|---|---|---|
| patches | depleting/relocating resource patches | .36 / 6 | 4 | 7 |
| corridors | two narrow horizontal productive bands | .28 / 5 | 3 | 5 |
| hazards | offset productive region with a hazardous strip | .42 / 7 | 4 | 9 |

There is no comparison of a rich-world candidate with a poor-world parent: **each habitat has its own champion**, and both sides of each matched test receive the same habitat, budgets, gates, seed and founders. Resource input is deliberately different *between* habitats, so a raw habitat ranking is descriptive, not proof that topology caused survival. All source budgets remain explicit; costs, transfer efficiency, lifespan and reserve conservation are not tuned away.

The canvas footer shows habitat, degree ceiling, edge flow, pantry throughput, actual changed-trait count, daily proposal ID, and habitat-specific validation parent. Full genes, cycle results and paired tests are in `/api/state` → `reincarnation`. Cycle results now include energy paid/income/losses, pantry feeding, spoilage, bond fuel and largest component. A rejected recipe is not used as the future recipe parent; rejection does not rewind the live world or kill carried organisms.

Field-harvest routing can send real surplus to adjacent hungry members before funding bonds. Pantry throughput changes real one-hop transport. Directional learning updates a bounded local preference from energy obtained after actual reshaping; it is not a pretrained network or a demonstrated intelligence advantage. Existing saving-policy inheritance and genome mutation continue.

## Separate daily program

`scripts/daily-ecosystem-review.mjs` is independent of the simulation. The Mac installer installs a second LaunchAgent, **`org.projectgenesis.daily-review`**, scheduled for **03:00 Mac-local time** after user login. The Mac must be awake and the simulation running. No ChatGPT conversation or this assistant's tools run automatically on your Mac.

The reviewer reads bounded summaries of recent cycles, energy costs/losses, starvation traces and matched results; logs its evidence and hypothesis; and atomically publishes a bounded JSON proposal. The server checks that file every ten seconds and applies a valid proposal at the **next cycle boundary**, never halfway through a world. It still goes through the habitat's matched tests before becoming a recipe parent. Only allowlisted values can change: no shell commands, source rewrites, arbitrary file paths, arbitrary URLs, energy-price discounts or unsafe code execution.

An optional AI reviewer is an **external experiment designer**, not an organism's brain. It does not issue per-tick movements or establish that organisms acquired its knowledge. All within-world sensing, energy handling, local learning and reproduction still follow the simulator's rules.

### Run now or preview

```sh
npm run review:daily -- --dry-run  # reads local evidence; no API call, claim or proposal write
npm run review:daily              # one logged review attempt per local day
```

Without API configuration it produces an explicitly labelled **offline heuristic**: date-seeded transport/topology variation, with a pantry-throughput adjustment when observed spoilage exceeds feeding. This is not presented as an AI inference. It is reproducible within a day and does not draw from the organisms' RNG.

### Optional actual AI review

Copy `.env.example` to ignored `.env.local`, then fill in:

```sh
cp .env.example .env.local
chmod 600 .env.local
```

```dotenv
GENESIS_DAILY_AI=1
OPENAI_API_KEY=YOUR_OWN_KEY
GENESIS_REVIEW_MODEL=YOUR_AVAILABLE_STRUCTURED_OUTPUTS_MODEL_ID
```

Do not put the filled file in Git or public server assets. The reviewer loads it locally; the main world and browser never receive that key. This uses the [OpenAI Responses API](https://developers.openai.com/api/docs/quickstart) and [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs), checked against official documentation. API usage belongs to your API account and is billed separately from ChatGPT. Only compact simulation metrics are sent, not images or other local files. The model is explicitly selected by you; no potentially costly default is silently chosen.

Limits: one attempted paid request per local day, no automatic retries, max 2,000 output tokens, bounded input, 90-second request timeout, `store:false`. Set project billing limits in your API account. An exclusive date-claim file prevents simultaneous runs from making duplicate calls; a crash after claiming can skip that day's review. A failed/refused/incomplete/invalid AI response leaves a labelled offline fallback when evidence was obtained. If the world is unavailable, it logs an error and does not fabricate observations. Configure the key **before** the day's real review; an already-claimed day will not make another call after configuration changes.

No paid API call was made during implementation. The request/schema/response checks and offline end-to-end integration are tested; actual model access and macOS launchctl scheduling require verification on your account/Mac.

## Files, recovery and controls

The new preset uses `data/mac-lab/ecosystem-world.checkpoint.json`, intentionally leaving earlier checkpoints untouched. Stop the old service, back up `data/mac-lab`, switch branches, run tests, then reinstall both agents. Old source fingerprints are incompatible; no old run is relabelled as this one. Champions, habitat state, consumed/pending daily proposals and validation queues are checkpointed.

Alongside the selected checkpoint: `daily-review-latest.json`, `daily-proposal.json`, and rotating `daily-reviews.jsonl` (approximately 5 MB plus one previous file). `daily-claims/` intentionally retains one tiny exclusive claim file per day to prevent duplicate charges. Journals are not unlimited archival storage. A dry-run may create the empty claims directory but never claims a day. Never delete a claim merely to retry billing automatically.

To stop daily review:

```sh
launchctl bootout gui/$(id -u)/org.projectgenesis.daily-review
```

To disable it across login, remove only `~/Library/LaunchAgents/org.projectgenesis.daily-review.plist` after unloading. The world service is separate. To disable API calls while keeping offline review, set `GENESIS_DAILY_AI=0` in `.env.local`.

## Measured evidence, not a success claim

Tests exercise eight effective bounded traits, three distinct habitats, fair initial worlds for parent/candidate in each habitat, habitat-specific promotion, checkpoint continuation, daily proposal validation, refusal handling, prototype-key rejection, duplicate-call prevention and real next-cycle application through HTTP.

A 3,200-tick headless run with seed 160104 produced:

| End of world / observation | Organisms | Bonds | Pantry energy delivered to members | Members holding local direction traces |
|---|---:|---:|---:|---:|
| patches, tick 1,000 | 6 | 0 | 117.64 | 0 |
| corridors, tick 1,000 | 5 | 0 | 47.03 | 5 |
| hazards, tick 1,000 | 44 | 22 | 46.59 | 38 |
| next patches world, tick 200 | 50 | 62 | 0 | 29 |

The first two trials lost their bonds; the hazard trial retained bonds into the next world. Differences include resources, topology, seed and inherited population, so this is **operational diversity, not causal proof or a validated survival improvement**. No tested mutation has been promoted merely to tell a success story. Stored traces are not evidence of intelligence. The run checked finite accounting and no unpaid actor debt at boundaries throughout. It also exposed and fixed uninitialized allocation counters in the newly active field-routing path; no energy was added by that fix. Reproduce with `node scripts/soak-ecosystem-lab.mjs` (raw output in ignored `data/ecosystem-test`).

Tests: `npm run test:ecosystem`, `npm run test:daily:integration`, `npm run test:lab`, `npm run test:lab:restart`, `npm run test:release`. Long-term survival gains and actual API-backed suggestions need sustained deployment/evaluation; they are not asserted from these smoke tests.
