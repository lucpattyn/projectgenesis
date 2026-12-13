# Local experience memory — experimental, not a survival guarantee

This branch adds acquired preferences to the existing ecological engine. It does **not** install an LLM, a pretrained model, a shape template, extra food, an age exemption or an immortal bond. The published stable demo is unchanged. The session evidence and promotion decision will be recorded in `EXPERIENCE_MEMORY_SESSION_2026-12-13.md`.

## What a member can learn

After actually helping an adjacent bonded member with a substantial meal or emergency energy transfer, a donor can pay to remember the encounter. At most eight encounters wait for feedback. Thirty-two ticks later the same physical connection must still exist, with the partner alive and adjacent, to receive a local viability acknowledgement. Broken links give no acknowledgement; a new connection between the same IDs cannot impersonate the old one. The feedback is a bounded proxy for useful continuing contact, penalized by declared transport and recording costs. It is **not a measurement of net ecological profit**.

A four-coefficient online predictor relates that outcome to an intercept and three local inputs: relative remaining life, operating-energy buffer and decaying support history on that connection. Weights start at zero. A mean-only predictor is recorded as a simple comparison. Coefficients and confidence fade every tick. No archive of coordinates, successful shapes or unlimited episodes accumulates.

The acquired predictor can bias a bounded fraction of otherwise legal local offspring site/partner choices. The original first legal choice remains the fallback. This first experiment does not prioritize food away from the hungriest members or add another reproduction impulse. Ordinary choices happen at the actual paid commitment: a single parent-link seed can instead fund one eligible local mentor, and a two-anchor renewal can replace its second eligible anchor. The seed budget and number of paid allocations do not increase. Ordinary birth positions keep their original ordering. `Biased plans` are proposals; `committedBirths`/the visible `applied births` count an actual changed placement or paid anchor, not necessarily a rescued bond. Offspring survival is measured separately. Self age/energy is observable when evaluating the parent fallback; no self-support episode is invented.

## Children and neighbours

Optional inheritance copies the general coefficients with small independent seeded variation and strongly diluted confidence. It copies no pending episode, partner ID, coordinates, food, topology or first-hand sample count. A child pays a small recording fee from its own real energy, only above its protected floor. The existing prime-genome mutation/reproduction process is unchanged.

Optional sharing happens only during an actual substantial direct food/support transfer. A teacher needs its own first-hand samples and confidence, pays a packet fee and is rate-limited. A neighbour blends in a weak general prior; receiving hearsay never counts as first-hand experience or grants teaching authority. Local evidence can subsequently override either inherited or received beliefs.

These are deliberately authored learning capabilities. Whether the learned preferences **help** is a separate controlled question. Showing that numbers transfer is not proof that a species has learned to survive.

This prototype is an additional optional acquired-state layer, not a newly evolved prime generator. It does not require a special shape or encode coefficients in the genome, and it is not yet restricted by a separate genetically generated memory/teaching capability. Existing genomic capabilities still govern the underlying reproduction/coupling actions. Treat that separation as a design limitation to review before integrating this permanently into the prime-generative philosophy. Calling the parameters inherited refers to weak acquired priors, not a new arithmetic mutation rule.

## Accounting and boundaries

- Episode admission/update costs 0.01 energy, prepaid; inheritance costs a fraction of that; a sharing packet costs 0.01. Fees are explicit body-energy debits and `energyEconomics.expenses.memory` entries. They cannot use a free component wallet.
- Fees protect the existing survival/bond funding floor and immediate operating buffer. An unaffordable record or packet is skipped.
- Only existing direct physical links admit encounters. This layer cannot remotely inspect or feed a distant partner. Ordinary pantry transport and paid loop physics retain their existing costs.
- Learning-choice and inheritance noise use independent, checkpointed RNGs. Off, cold and rejected decisions cannot reroll ecological/genetic randomness.
- Cycle transitions clear pending episodes and per-world counters before IDs remap, but carried living objects retain their decaying general beliefs. Ages, body energy, inventories and bonds retain their existing carry semantics. Fresh descendants inherit only if that switch is enabled.
- Dynamic comparisons need not have exactly the same fee traffic after behaviours diverge. The frozen controlled task has explicitly matched exposures/fees. The laboratory `permuted` mode mismatches delayed feedback; singleton batches use a lagged observed label and are counted separately, not described as a perfect dynamic shuffle.
- Four bounded coefficients and eight pending episodes limit memory per member. CPU measurements are computation costs, **not electrical-energy savings**.

## Try it locally

```powershell
npm run test:experience-memory
npm run test:release
npm run start:memory
```

Open `http://localhost:3002/`. This is a separate optional **research illustration**, not a promoted survival preset. It uses development seed 713317, local learning, ordinary-transfer experience and weak child inheritance; paid neighbour sharing is off because its screening tradeoffs were worse. This illustration was fixed before opening held-out outcomes, not selected as their winner. Stable and paid-nursery comparison worlds use ports 3000 and 3001. The small status line reports lessons, applied birth choices, inherited priors and paid sharing **for the current world**; counters return to zero each cycle. Memory alone need not cause an immediately different-looking shape. Its seed differs from the stable live world, so comparing those two canvases is not a matched experiment.

Final evaluation: no content-qualified survival gain; see `EXPERIENCE_MEMORY_RESULTS_2026-12-13.md`. At the later handoff the research server was restarted cold and paused at tick 341, cycle 0, speed 1; press Resume to watch, or Reset to start again. The earlier paused world was lost when its server process stopped. This is local only, not a deployment or an always-on service guarantee.

Startup variables:

| Variable | Values | Stable/default |
|---|---|---|
| `GENESIS_EXPERIENCE_MEMORY` | `off`, `observe`, `learn`, `permuted`, `random` | `off` |
| `GENESIS_EXPERIENCE_INHERITANCE` | `none`, `parent`, `scrambled` | `none` |
| `GENESIS_EXPERIENCE_SHARING` | `0`, `1` | `0` |
| `GENESIS_EXPERIENCE_ORDINARY_SUPPORT` | `0`, `1` | `0` |

`observe` pays/learns without influencing choices. `permuted`, `random` and `scrambled` are research controls, not recommended world behaviours. Random choice uses the same bounded confidence-limited opportunity but ignores the learned value ranking; it is not claimed to have identical switching frequency or later traffic. Existing checkpoint settings take precedence over startup presets; checkpoint compatibility is strict, so do not load an old-code checkpoint by bypassing its fingerprint.

The ordinary-support revision also records full configured normal body-transfer quanta, rather than waiting for emergency/pantry transfers. It creates no extra exchange. Its smaller meals bear a larger recording-cost penalty. It is a separate research switch; do not assume more recorded lessons means better survival.

The live page's **integrated delayed-cue task** and saved **Evolution Lab** panels show older, different experiments. Their saved accuracy or memory-write/read scores are not this experiment's results. For this learner use the small `experimental memory` caption and the source-pinned results report. The memory lives in the server process and can cross natural cycles through carried members/children; server restarts are cold unless the existing explicit checkpoint feature is configured. Never bypass checkpoint compatibility checks to reuse an older code fingerprint.

Reproduce the initial local screen from its pinned code revision, not a later edited checkout:

```powershell
node scripts/run-batch.mjs --manifest config/batches/experience-memory-commitment-screen.json --out data/experience-commitment --workers 3
```

Raw results include source hash, Node version, all seed outcomes, cycle transitions, pantry/cargo conservation checks, fees, feedback/choice counts, predictive errors, structural lifetimes, hunger exposure and CPU. No feature should become the default simply because its best seed looks attractive.
