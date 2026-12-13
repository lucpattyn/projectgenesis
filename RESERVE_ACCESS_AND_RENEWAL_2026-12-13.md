# Paid reserve access and generational renewal

13 December 2026 · branch `codex/genesis-consolidation` · local research, not pushed/deployed.

## Outcome in plain language

Stored food can now fund a real local replacement before an ageing member dies. The parent is not rejuvenated: the child has a new ID, age zero, ordinary genetic inheritance/mutation and a paid endowment. Real food is withdrawn; real new connections are funded.

The corrected **parent-linked** experiment reduced hunger deaths/rates in three of five seeds and matched the other two. Seven pantry-funded children reached 50 ticks of age. Four were subsequently observed alive with at least two active physical connections at least 50 ticks after their parents died of maximum age. This is a concrete generational-handover result, not just decorative storage.

However, **the predeclared primary metric—total bond-time—did not improve**. Some colonies became smaller. One held-out world's longest observed structural lineage increased from 715 to 1,602 ticks, but its final population fell from 35 to 7 and final bonds from 27 to 12. Do not advertise the favorable lifetime without that tradeoff. This is promising organizational continuity and lower hunger burden, not solved survival, indefinite persistence, learned intelligence or a universally superior default.

## What was missing

Existing fast-loop circulation equalizes **body energy**, while pantry inventory is separate. Ordinary pantry feeding handles immediate/declining-body needs, not an older parent's full reproduction budget. Existing reproduction checks can therefore reject an older parent even when its paid loop holds enough edible inventory. Births linked mainly to a retiring parent also risk becoming dangling tails when that parent dies.

The experiment adds a reserve-redemption capability, not more energy income or relaxed age limits. The previous basket-capture experiments remain off; harvesting more live surplus was not the answer.

## Rules and bounds

### Optional urgent fast feeding

`GENESIS_FAST_PANTRY=1` lets a member redeem GREEN/BLUE stores through a currently funded, intact, selected fast-loop compartment. Lowest operating runway is served first, only to the existing operating target. Transport loses energy at `loopEfficiency ^ shortestLoopHops`; ownership is debited once and capacity respected. Donors retain food covering their own immediate deficit. It does not reach across a component or the world.

This is an explicit new fast transport tier within the same bounded paid compartments already used for instantaneous body circulation. It is not a claim that ordinary pantry cargo moves faster than one bond hop per tick. The first small ablation showed little/inconsistent need for this tier, so it is **off in the selected demo**.

### Pantry-funded nursery

`GENESIS_RESERVE_NURSERY=1` enables:

1. Use only an alive, coupling-capable parent in an intact, funded fast-loop compartment, at the existing renewal age (55% of maximum age). It may receive at most one additional reserve-funded renewal in its life. A natural older-parent birth in that tick counts instead.
2. Find a real adjacent walkable, unoccupied site. Respect degree bounds, ecological reproduction opportunity and any enabled supported-development population/global/component connection caps.
3. Plan—not yet debit—available GREEN/BLUE food in that one compartment. Protect other owners' immediate edible needs. RED is not turned into body nutrition. Charge shortest-loop-path conversion loss.
4. Require the normal retained parent and offspring funding floors, pending upkeep, full fresh-connection budget, body capacity and affordability/runway checks. The parent must actually need a meaningful pantry top-up; this is not another body-only reproduction impulse. No debit occurs if site, budget or opportunity fails.
5. Commit the food transfer, then call ordinary genetic reproduction. Both parent and child receive the normal split; any non-conservative custom split loss is explicitly charged, and a split that would create energy is rejected by this optional layer.
6. When the child can couple, spend parent surplus on two fresh connections at the existing initial reserve and strength. These connections are directly prepaid newborn connections, not copied immortal edges or extra free creation reserves. This is an authored budding/inheritance capability; it is not learned mutual bonding consent. Ordinary upkeep, separation, energy exhaustion and age can still break them. A mutation that removes coupling does not receive forced connections.
7. Parents age and die normally. The cohort log is bounded; checkpoints preserve owner inventory, actual parent/child aliases and the separate nursery RNG. Cycle carry keeps actual surviving objects, not rejuvenated copies.

The experimental parent-linked version connects the child to its parent and a nearby loop member. `GENESIS_NURSERY_PEERS=1` instead requires two nearby surviving peers already connected to the parent. A fixture proves that a paid peer-linked child can retain a closed path after its real parent dies, but this stricter geometry often cannot activate. It did **not** show a general advantage in the ecological trials, so it is off in the demo.

No new ages, energy prices, reserve fractions or shape whitelist were tuned. The new policy reuses existing age eligibility, physical compartments, genetic mutation, budget floors, opportunity, initial reserve and degree limits. Nevertheless nursery scheduling and connection placement are authored behavior, not spontaneous learned intelligence.

## A false positive found and fixed

The first prototype consumed the main ecological RNG when a nursery opportunity draw failed. A peer-linked run changed its world despite making zero nursery births. That invalidated causal interpretation of the earlier nursery performance numbers.

Fix: nursery opportunity draws now have their own seeded/checkpointed RNG. Failed attempts do not change ordinary food, movement or genome draws. Actual successful reproduction still uses ordinary genetic reproduction and its RNG. A 50-tick denied-attempt test compares complete physical snapshots/RNG against the disabled control; an active-nursery checkpoint test proves resumed and uninterrupted trajectories match.

Old nursery performance datasets are explicitly marked **superseded**, not pooled with corrected evidence. An initial validation using 782113/982451 was aborted after two completed jobs, without inspecting those outcomes for policy selection. Its four unfinished jobs are not hidden successes or failed biological runs. Those seeds were retired. Fresh, verified-unused validation seeds 884321/993721 were declared before the corrected validation; no ecological tuning followed those results.

## Corrected parent-linked results

The screen used three development seeds × three arms × 1,200 ticks. Validation used two untouched seeds × the same three frozen arms × 2,000 ticks. Fifteen corrected jobs, 22,800 ticks, no failures. Every completed directory was validated/re-opened with one worker and skipped without re-execution. Screening and validation remain separate; n=2 validation is small. No 10,000-tick soak or 30-seed study was performed.

Values below are **control → parent-linked nursery**. Hunger rate is deaths per 1,000 alive organism-ticks, not a probability or a complete lifetime hazard model.

| Seed / horizon | Hunger deaths | Hunger rate | Bond-time | Longest observed structural lineage | Paid nursery births / verified post-age-death handovers |
|---|---:|---:|---:|---:|---:|
|160104 / 1,200|9 → 5|0.1538 → 0.0875|64,342 → 64,268|743 → 1,111|3 / 1|
|160121 / 1,200|10 → 8|0.2233 → 0.1765|44,577 → 43,628|931 → 931|1 / 1|
|160138 / 1,200|5 → 5|0.1481 → 0.1481|29,717 → 29,717|641 → 641|0 / 0|
|884321 / 2,000 — validation|31 → 12|0.3806 → 0.1751|79,856 → 72,448|715 → 1,602|3 / 2|
|993721 / 2,000 — validation|44 → 44|0.4212 → 0.4212|119,032 → 119,032|951 → 951|0 / 0|

The first, second and fourth cases consumed 55.56, 14.09 and 46.63 delivered pantry-energy units for nursery top-ups. The nursery credited no new income source: food/gate income still follows existing world rules and can differ after actual behavior changes. The first two world recipes were identical across matched arms. The two inactive cases matched the measured control physical outcomes, consistent with the failed-attempt RNG fix.

Seven nursery children reached age 50; none died before that checkpoint. Four qualifying handovers were observed. Two handovers in the first screen remain pending at its horizon; these are not counted as successes. Handover means the descendant is alive and has at least two live adjacent, non-dormant bonds at an observation at least 50 ticks after the actual parent's biological death. It does **not** mean identical edges stayed continuously intact for 50 ticks. Cycle removal is censored, not miscounted as biological death. Parent references were available for every measured child (zero missing-parent observations).

Structural lineage is the existing conservative graph-continuity observer, not genetic lineage alone. Reported maxima can be right-censored at the horizon. The paid-handover metric and structural-lineage measurement are different forms of evidence, not interchangeable counts.

### Peer-linked comparison — do not select by intuition alone

| Development seed | Peer-linked bond-time (control) | Hunger deaths (control) | Paid births / age handovers |
|---|---:|---:|---:|
|160104|63,445 (64,342)|10 (9)|1 / 1|
|160121|42,732 (44,577)|8 (10)|1 / 1|
|160138|29,717 (29,717)|5 (5)|0 / 0|

Peer-linked renewal did not activate on either validation seed and matched those controls. Its attractive fixture is not a reason to enable it globally. Parent-linked renewal is the narrower experimental demo choice, with explicit persistence/size tradeoffs—not a promoted winner on the primary metric.

## Observe without replacing the stable world

```powershell
npm run start:renewal
```

This runs `config/demo-reserve-renewal.env` through `scripts/start-renewal-demo.mjs`, on **http://localhost:3001/** bound to loopback. The launcher does not bind, reset or reconfigure **http://localhost:3000/**. At this session's final health check, the old control process was found stopped and was restarted as a fresh stable world; no recovery of its previous state is claimed. The seed remains 160104 for a familiar comparison; no favorable validation seed is substituted into the demo.

Watch ordinary food-colored `+` stores, local food-use flashes, births, and the small **nursery used / funded renewals** footer. Nursery use is delivered food energy, not newly created energy. Counters reset per world. The new run uses nursery on, urgent fast feeding off, peer-only wiring off, new basket capture off, memory-message experiments off and inherited saving off. All other stable-demo settings are retained.

The two live worlds are separate processes/origins and need not be at the same tick or cycle. Use the matched headless records for quantitative comparison. No production/public default was changed; `npm run start:demo` remains the original control. This loopback experimental launcher is not a deployment instruction.

## Verification, source identity and handoff

Passed: `test:reserve-access` (including paid balance, post-parent-death closed path, no rejuvenation, failed-attempt non-intervention, active checkpoint continuation and caps), `test:consolidation`, `test:batch`, `test:release`, plus startup smoke tests for stable, old experimental, waste-basket and reserve-renewal presets.

Corrected physics/observer snapshot: `4092f630cc2a311ea3db88bfaefba98a7904c91f`; Node v24.14.1; batch source fingerprint `2b5f3a506d93116c0af4ef0afdea78a69cdf7b9820e937723a66811efe9d07a8`. Later code snapshot `e4ce1cb` adds the demo and defensive supported-development caps. A fresh control/nursery replay matched both complete deterministic outcome and full final-state digests exactly against the corrected snapshot; the cap guard does not affect this support-off ecology. Raw per-run costs, configs, ownership residuals and paired summaries are preserved; CPU time is not measured electrical energy.

- Corrected evidence: `research-results/reserve-renewal-rng-fixed-screen-2026-12-13`, `research-results/reserve-renewal-rng-fixed-validation-2026-12-13`.
- Post-cap-guard parity subset: `research-results/reserve-cap-guard-replay-2026-12-13` (two jobs only, not another full screen).
- Superseded prototypes: `research-results/reserve-access-screen-2026-12-13` (source `780f0ed`), `research-results/peer-renewal-screen-2026-12-13` (source `4edcdd6`); read their status warnings.
- Aborted validation: `research-results/aborted-reserve-renewal-validation-2026-12-13` (source `64edb0d`); read `ABORTED.md`, not as confirmatory results.

Next research question: can the lifetime/size tradeoff be improved through better local placement and replacement timing without spending more energy or retuning on these validation seeds? Hold nursery rules fixed as a comparison, declare new screening/validation blocks, and measure both structural continuity and bond-time. Do not merely increase forced births, weaken ageing, add subsidies or reinterpret this primary-metric failure as a universal success.
