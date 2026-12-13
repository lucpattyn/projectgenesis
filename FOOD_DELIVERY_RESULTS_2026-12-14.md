# Food delivery: what actually limits survival

Work began 13 December, 23:43 Asia/Dhaka and crossed midnight. Local branch `codex/urgent-food-delivery`, based on preserved memory branch `74ee129`. No remote push or stable/default promotion.

## What changed

- Optional urgency-first pantry feeding: direct consumers compete on their own remaining operating buffer rather than organism-array order. Paid remote requests can carry the originating member's estimated depletion deadline; donors rank received packets, not remote-current-state lookups.
- Optional periodic positive-only requests: on the existing 16-tick schedule, a member with no edible deficit sends no request. Genuine requests still pay the original per-hop energy cost and food still moves through real bonds, one hop per tick, with finite bandwidth, inventory and loss. This is a cheap authored protocol, **not learned intelligence** or a cancellation/acknowledgement system.
- Read-only diagnostics distinguish critical members with accessible stores from actual starvation without nearby food. No extra energy, immortality, reduced biological operating cost or new reproduction privilege was added.
- Corrected a pre-existing server startup ordering fault: local messaging was validated before recipe application enabled the adaptive world. Effective settings are now validated after recipe/checkpoint restoration. This startup-only fix does not change the headless actor rules used in the frozen studies.

Default `deliveryPolicy=legacy`, `localMessaging.positiveOnly=false`; the previous acquired-memory mechanisms also remain off in ordinary presets. The explicit research demo differs, as documented below.

## Controlled delivery result

In a three-member food competition, the same finite meal leaves a critical recipient below its next operating bill under array-order feeding, but covers that bill under urgency. This holds in both legacy-reference and bandwidth-limited local-only modes. Inventories plus transport loss balance; no ecological RNG is consumed. A separate received-packet fixture proves that an urgent remote request gets the existing outgoing food budget first without a second hop in the same tick.

In the four-member transport fixture, positive-only requests deliver **2.823576 energy by tick 12**, with the same first useful arrival at tick 7 as scheduled reporting. Signal cost is **0.03 versus 0.12**. On a matched 40-tick graph where nobody needs food, old reporting spends 0.36 and positive-only spends zero. These are real but constructed protocol improvements, not population-survival evidence.

## Whole-world urgency screen: modest changes, no overall pass

Three fresh seeds, 1,200 ticks each, four arms; 12/12 complete with no failures/missing. All runs cross one 1,000-tick world change. Source `bdbcd84`, hash `0aba2a16de123e3f8769a25f72b3041b8fcd0192e3a1184bff8e0e137c763946`, Node v24.14.1.

Seed order: 271401 / 271419 / 271433. Hunger is actual energy-exhaustion deaths divided by alive organism-ticks × 1,000; cycle removals are not deaths.

| Policy | Hunger burden per seed | Total bond-ticks |
|---|---|---:|
| Existing reference | .0686 / .3777 / .3171 | 362,707 |
| Urgent reference | .0686 / .3668 / .2708 | 361,883 |
| Existing paid messages | .1389 / .1840 / .2371 | 150,400 |
| Urgent paid messages | .1923 / .1378 / .2313 | 137,723 |

Direct urgency slightly improves pooled hunger but increases the small critical-with-stock exposure (10 to 12 member-ticks after normalizing population exposure), failing the frozen non-increase guard. Paid urgency loses 8.4% of aggregate bond-time, failing the 5% structural-loss guard. No validation winner was substituted. [Raw outcomes and exact stopping decision](research-results/urgent-delivery-screen-2026-12-13/STATUS.md).

## The actual starvation trace changes the diagnosis

Read-only instrumentation at real starvation decisions, development seed 713301:

| Horizon | Hunger deaths | With own edible stock | With adjacent surplus | With connected-component surplus |
|---|---:|---:|---:|---:|
| 1,200 ticks | 7 | 0 | 0 | 0 |
| 2,000 ticks | 268 | 0 | 3 | 16 |

Most observed deaths were **not members sitting beside a full, usable pantry**. Some late remote access failures exist, but learning to route stored food cannot directly solve a local shortage when that connected structure has no stored food. This is one diagnostic seed and a snapshot at death: it does not prove that earlier delivery, movement, harvesting or avoiding waste could not have prevented more deaths. Body energy, external field food, protected reserves and in-flight cargo are not automatically interchangeable edible stock.

[Exact event records](research-results/urgent-food-audit-2026-12-13/713301-2000.json). The audit never supplies remote information to an actor.

## Cheaper-signal screen

Separate frozen source `a975ea8`, hash `e24afe318b8622b64d386091f18d6a49f298e86f6cc8710d7718b10c21c3d5fa`; three fresh development seeds 291401/291419/291433, 1,200 ticks, scheduled16 versus scheduled64 versus positive16. **9/9 completed, zero failures/missing**, digests audited. The previous profile, costs, food, queues, TTL and cargo rules stay fixed. No urgency or acquired memory is combined with it. The manifest and selection gate were fixed before outcomes.

| Policy | Hunger burden, seed order above | Total bond-ticks | Signal energy spent | Useful food consumed |
|---|---|---:|---:|---:|
| Existing 16-tick reports | .3169 / .4847 / .1665 | 154,258 | 1,273.82 | 50.02 |
| Slower 64-tick reports | .2811 / .3378 / .2748 | 144,870 | 435.49 | 23.72 |
| Positive-only 16-tick | .3509 / .5542 / 1.1685 | 226,507 | 202.11 | 224.42 |

Positive-only reduces total signalling energy **84.1%** and delivers **4.49×** as much useful food; normalized by alive organism-ticks the useful delivery increase is about **3.13×**. This is a transport/protocol efficiency result, not matched equal traffic or a reduction in hardware watts. It is **not a survival win**: hunger burden worsens on every seed, and pooled burden rises from .32046 to .87085. More aggregate bond-time does not excuse that regression. On the third seed, births rise from 162 to 412, alive exposure from 54,067 to 121,523 organism-ticks, and hunger deaths from 9 to 142; age deaths are 37 versus 35. This suggests a growth/resource mismatch to test, not an established causal explanation. No reproductive restraint or food subsidy was added to make the candidate look successful.

Slower64 wins two hunger pairs but loses 6.1% bond-time, failing the 5% loss guard. Positive16 wins zero hunger pairs. Neither clears the declared gate, so no fresh validation or default promotion was performed. [All raw outcomes](research-results/positive-delivery-screen-2026-12-13/STATUS.md).

Even a large useful-food/signalling-efficiency gain is not enough to claim better structural survival. Fresh comparison with local-only transport is required before any promotion. Positive-only request timing and sender identity themselves carry information; it is not an information-free control or spontaneously learned language. The older 16-tick zero-inclusive protocol remains available for clean content-control experiments.

## What you can watch

`npm run start:delivery` serves **http://localhost:3003/**, separate from the preserved port-3002 memory illustration. Research seed 291401 and positive-only mode were fixed before its screen outcomes; no favorable held-out canvas was selected. It was paused at tick 348, cycle 0, speed 1 for handoff.

Look for food-colored `+` marks in stocked loops, real food-transfer flashes along bonds, and the compact `comm real positive-only` caption showing signal hops, useful consumed food and signalling cost. At the paused beginning, members are well fed, so zero request hops/cost is expected—not a stalled protocol. Resume to watch demand develop, or Reset to see the start. Existing integrated image-task/Evolution Lab panels are older experiments, not these results. No viewport override or published deployment was made.

## Next decision

Do **not** attach inheritance or another memory model to this weak survival signal. First separate (a) expensive empty signalling, (b) the few time-critical deliveries with existing stock, and (c) replenishment/foraging failures where the structure has no food. Route learning needs frequent, consequential choices and a physically returned paid acknowledgement of useful delivery; that layer has deliberately not been added in this pass. A cheap heuristic must be the benchmark, not a missing control.

Reproduce with `npm run test:delivery`, `node scripts/report-urgent-delivery.mjs research-results/urgent-delivery-screen-2026-12-13` and the source-pinned batch manifests. Checkpoint fingerprints intentionally change with simulation/server code: use a new checkpoint path, never bypass compatibility checks. All changes are local; user-owned unrelated work remains untouched.

## Verification / scope boundaries

Delivery fixtures, positive-only pending-cargo checkpoint/replay, paid local messaging integration, generic multi-cycle checkpoint tests and the release suite pass. The release suite now clean-starts all seven presets, including the previously broken messaging startup and new delivery illustration. Memory-off/default physical state, ecology RNG and carry match baseline `16e8952` at 400 ticks across a transition, with nursery off/on; only new configuration labels are excluded from that physical comparison. Food/cargo ledger residuals in both screens remain below 1e-8. All 21 planned screen runs are archived; no failing seeds were dropped.

The new routing memory, child inheritance, acknowledgements and cancellation protocol were deliberately **not** added. The cheap controls did not establish an ecological improvement worth amplifying with another memory layer. The appropriate next hypotheses are resource acquisition and whether birth demand outruns local replenishment—not increasing memory influence or adding free rescue food.

The final read-only 2,000-tick diagnostic replay reproduces the same starvation events/counts with all new modes off. Its identity is captured before execution; [provenance and overlapping-prefix caveats](research-results/urgent-food-audit-2026-12-13/STATUS.md). Final source hash after the server-only startup fix is `d2827f7cb8a5926b23a0c98c700a0b7952fe6781ae0fcc67c1ca79ad3276c75a`; the two screens retain their own original pinned hashes. Tests, documentation and UI-only changes do not alter those frozen actor outcomes.
