# Stage 3: paid local demand messages and real food responses

Development branch `codex/genesis-consolidation`, 9 November 2026. No delivery reinforcement, new energy source, forced connection, contact exchange or learned semantics is added. Reference mode is the default; published release/presets are not changed.

## Mechanism

Real/shuffled modes advertise bounded edible demand, including zero-demand reports, on the same fixed node-local cadence. This deliberate first-test change from sparse hunger-only requests prevents packet presence itself revealing hunger in the null control. Forwarding/arbitration is independent of payload content. A frozen-chain fixture checks identical sender/receiver/timing/ID envelopes and communication cost, while only real demand causes useful receipt. This is not a claim of exactly matched ecological traffic after food alters survival or connectivity.

Signals cost 0.01 body-energy units per transmitted hop, travel through actual live adjacent non-dormant bonds, and arrive in the following tick. There are bounded hops/lifetimes, two sends per node per tick, duplicate tombstones, cooldown, at most 32 routes/64 seen IDs/32 cargo entries per node and rotating actor order. Forwarding protects the sender's last operating payment; unaffordable signals wait. There is no world-wide hunger lookup for real donors.

Donors use their own actual GREEN/BLUE surplus and a temporary reverse entry learned from an incoming request. Cargo is separately tagged but still owned food, never duplicated in ordinary inventory. It obeys the existing capacity, transfer loss and per-sender bandwidth. New arrivals cannot move again or be consumed until the next tick. Ordinary neighbor feeding, message cargo and storage routing share that bandwidth in every new treatment. RED remains maintenance fuel, not edible message cargo.

Cargo is protected from ordinary consumption/upkeep while in transit; receivers use it for actual local need, with unused/oversupplied quantities becoming ordinary owned food. Only actual consumption up to the advertised amount is credited as useful messaging. No reward is paid. Multiple donors may overrespond: local quantity/capacity limits and release prevent duplication, not a hidden perfect global reservation. Broken/expired reverse routes release food at the current owner; food does not teleport home. Death, spoilage and transport loss enter the pantry and cargo ledgers.

Cycles clear routes, tombstones, wire messages, epochs and cargo tags before member IDs are remapped. Tagged stock becomes ordinary stock once; qualifying carried owners retain it under existing carry rules. Checkpoints retain pending messages/cargo and independent RNGs exactly. The new physics fingerprint rejects old checkpoints until migration; use a new checkpoint path, do not overwrite old saves.

## Treatments

- `reference`: unchanged centralized demand gradient and legacy pantry transport; no messages.
- `local-only`: no centralized remote hunger gradient and no messages; local feeding/storage behavior and bandwidth match the other new treatments.
- `real`: truthful paid demand reports, reverse-route responses.
- `shuffled`: same protocol/cadence, but a deterministic nonzero rotation assigns reported needs across bonded nodes, including zeros. This global permutation is a negative-control intervention only, never an organism capability. It uses no ecological RNG draws. In a changing world it is not guaranteed to preserve actual traffic or costs; report those explicitly.

Storage-directed chamber gradients, body sharing, loop circulation, component reserves, gates and environmental support remain background mechanisms. This does not establish that the whole world is decentralized. Only the **remote hunger-routing decision** is replaced. New modes also cap direct pantry neighbor feeding by the same sender bandwidth; the separate reference preserves the legacy behavior. There is no hunger-gradient fallback hidden in real/shuffled/local-only mode.

## Controls and diagnostics

`GENESIS_LOCAL_MESSAGING=reference|local-only|real|shuffled`; default reference. `npm run start:messaging` is an optional experimental preset, not a new default and not automatically launched. It requires adaptive morphology, pantries and adaptive reuse. Configuration lives in `bond.localMessaging`.

The compact footer shows hops, actual useful food consumed and signal cost. Pale-blue flashes are requests; food-colored flashes are cargo. Food `+` totals include protected in-flight stores. Snapshot `bonding.localMessaging` includes committed/held/arrived/useful/released/lost quantities and the cargo ledger residual. Per-world diagnostics retain only the latest 128 message envelopes; message and drop counts are cumulative for that world.

Cargo identity before a world transition:

`committed = held + usefulConsumed + released + spoiled + deathLost + transferLoss`.

The ordinary pantry identity also includes cargo exactly once. Cycle reports record outstanding cargo before tags clear; counters reset with the world. These are not claims of a closed global energy system or electrical savings.

## Verification and fixed screen

`npm run test:messaging` covers a three-edge chain, matched real/shuffled envelopes, actual food loss and body debits, capacity/competing donors, shared bandwidth, queue limits, duplicate/expired packets, broken/dormant links, unaffordable sends, death/reset cleanup, reference/RNG parity, checkpointed in-flight food, cycle/epoch safety and deterministic prefixes. Existing batch, checkpoint, pantry and release tests are retained.

Frozen fixture (12 ticks, no external food production, spoilage disabled for isolation): first useful real delivery at tick 7; useful consumed 2.823576 versus 0 under shuffled reports; identical message envelopes and 0.12 signal-energy expense. This demonstrates authored information-dependent delivery on that fixture, not evolved communication or general ecological superiority.

The predeclared ecological screen is `config/batches/messaging-screen.json`: four treatments, three prior development seeds, 2,000 ticks each, primary outcome starvation deaths. Held-out seeds are declared but not automatically used. All arms retain the same reproduction setting (runway off). Compare real with local-only **and shuffled**, with the reference as a separate benchmark; account for actual costs and all failed runs.

## Measured ecological screen — do not promote

All 12 screening jobs completed (24,000 ticks, no failures) at immutable code `1aafdfb0fa532a2c9b6fd3495e88c26d4204461c`, Node v24.14.1, source hash `badfe581a3099955a29fc49cdc0a21ff226a9520a2e21022d4a16b8d95753bf6`. Raw records, actual configurations, costs and paired summaries are in `research-results/messaging-screen-2026-11-09`.

| Seed | Reference / local-only / real / shuffled hunger deaths | Real / shuffled useful food | Real / shuffled signaling expense |
|---|---|---:|---:|
|160104|124 / 134 / 136 / 173|199.595 / 65.921|1764.13 / 1871.11|
|160121|20 / 26 / 39 / 22|42.040 / 5.321|591.43 / 558.87|
|160138|17 / 10 / 46 / 28|83.534 / 12.020|1340.58 / 516.88|

Truthful content delivered more tagged useful food than shuffled content on all three seeds. But the declared primary outcome failed to improve: real messaging caused 2/13/36 more hunger deaths than local-only (mean +17; descriptive paired bootstrap interval +2 to +36). Versus shuffled, the death differences were -37/+17/+18: mixed, not a convincing content-dependent survival gain. Death counts are not population-normalized mortality rates; greater growth also changes exposure. Real messaging increased bond-time relative to local-only in two seeds and decreased it in one, with much larger final population in the third. Do not select the attractive third seed while ignoring its costs/deaths.

Real/shuffled traffic and cost diverged in the dynamic ecology; the matched-envelope claim applies only to the frozen fixture. All pantry/cargo checks passed; maximum absolute cargo-ledger residual was below `3e-11`. Useful food is transferred existing inventory, not generated energy. Thread CPU includes changing population/workload and is not an electrical measurement.

Decision: retain reference behavior as default, with no reinforcement bonus. The content-sensitive transport mechanism is real, but this fixed-cadence protocol is too expensive to claim an ecological improvement. A future *separate* protocol study can reduce redundant advertisements with explicit silence/identity leakage controls. No held-out validation, 30-seed screen or 10,000-tick messaging soak was run. Continue ablation/evolution independently rather than stacking survival bonuses onto this negative primary result.
