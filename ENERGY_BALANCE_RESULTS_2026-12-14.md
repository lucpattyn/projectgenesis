# Energy balance — measured costs, waste and bounded adjustments

Local branch `codex/energy-balance`, based on preserved `codex/urgent-food-delivery` at `055a6bc`. Work begins approximately 00:15 Asia/Dhaka, 14 December. **Evaluation complete: no tested parameter change earns survival promotion.** Stable defaults and existing live worlds remain unchanged; no remote push. The opt-in partial-harvest capacity bug is corrected, but neither that rule nor a provisioning margin generalized reliably.

Main finding: moving/operating charges are substantial, but simply cutting them can change growth and worsen later starvation. Roughly 37% of harvested income is discarded, food pressure uses tile counts rather than remaining/color-specific calories, structural-capital bonuses are credited outside the main food-income ledger, and negative balances are clipped before later rescue income. These are reasons for an explicit energy-accounting repair, not evidence that another arbitrary discount will solve survival.

## What the unchanged ecology actually spends

Three development seeds, 713301 / 713317 / 713333, 2,000 ticks and one 1,000-tick world transition. Acquired experience memory, paid local messaging, nursery and unconditional support are off. Existing genome-generated environmental-memory capabilities may still appear through ordinary evolution; those are not the previous acquired-memory layer.

| Seed | Harvested income | Operating charges | Discarded overflow | Movement-related charges | Hunger deaths |
|---|---:|---:|---:|---:|---:|
| 713301 | 200,256 | 142,172 | 58,177 | 62,491 | 268 |
| 713317 | 195,893 | 123,619 | 62,174 | 53,342 | 118 |
| 713333 | 127,883 | 49,710 | 75,771 | 29,055 | 35 |

Across these runs, **37.4% of harvested income is discarded as overflow** even after existing captures. Movement-related charges are **45.9% of operating charges**. Genome/persistence maintenance accounts for about 22.6%, perception 15.4%, and body coupling plus paid edge upkeep about 15.0%. Ordinary signalling is small in this reference configuration; expensive local-message traffic from the previous experiment is not being used to explain this baseline.

These are distinct quantities: harvested income is not all food generated or lying on the map. Reproduction and transfers are allocations, not an additional operating bill. Whole-run aggregate income does not mean every component has access to it at the time it is needed. Starting/cycle energy budgets, stored food, edge reserves and death losses also matter. Expense counters can record a requested cost larger than the final tiny body balance before it clamps to zero; this audit is not an exact closed-system energy proof.

Two concrete old assumptions prevent treating the ledger as closed physics. `applyFacetHarvestAdvantage` grants a .16 meal-proportional structural-capital bonus without debiting the eater: a 20-unit meal can grant 3.2 capital on top. Also, `finishAct` clips negative body energy to zero before later field income/support; an isolated -.5 balance followed by .8 field income becomes .8, not .3. The first is a designed bonus; the second forgives an unpaid deficit. Neither was introduced or increased here, and neither is silently fixed during these matched comparisons. Reproduce with `node scripts/audit-energy-assumptions.mjs`. They need a separately controlled accounting repair before any claim of strict energy conservation; a negative aggregate ledger residual alone is not proof that movement is incorrectly subtracting actual joules.

## Movement is not charged only for successful moves

The base move cost is 1. A founder also pays 0.08 persistent-state maintenance and 0.12 perception. A lone blocked/nonmoving member normally still pays the full 1 movement charge plus 0.15 idle charge: **1.35 per tick**, versus **1.20** for a successful ordinary move. Bonded members instead pay the existing lower stationary factor (adaptive profile .18), body coupling .10 and normal maintenance/perception; reshaping separately pays a full move cost. Rigid component translations do not add another explicit debit. Therefore the movement ledger mixes attempted movement, stationary operation and real reshaping; it must not be read as displacement count or physical joules.

The accounting is internally implemented that way, but it is a modelling choice worth revisiting—not a reason to make all motion free. This pass tests only a bounded 15% scalar reduction, consistently used by body billing, reshaping and affordability calculations, rather than changing every biological cost.

## First screen — both simple candidates rejected

Frozen source `1e4350c`, separate from the read-only audit source `80e1bce`. Nine complete runs: baseline, existing body-only partial harvesting, and movement cost .85 on each seed. No food-yield, generation, age, maintenance, signalling-price or reproduction-rule change.

The predeclared gate requires ≥5% lower pooled hunger burden, ≥2 paired wins, ≥95% aggregate bond-time and ≥80% aggregate final population, no extinction and no seed hunger burden increasing >25%. These are pragmatic exploratory guards, not a significance test. Audit and screening baseline repeats are not extra independent samples.

- Body-only partial harvesting: hunger burden drops, but only **36.3% of baseline bond-time** and **24.1% of final population** remain. Lower deaths largely accompany a shrunken ecology; rejected.
- Movement .85: two seed-level hunger wins, but pooled hunger burden **increases 51.1%**, bond-time falls to **78.9%**, final population to **64.0%**, with a severe first-seed regression. Cheaper operations can change growth and subsequent resource pressure; it is not automatically better survival. Rejected.

All outcomes are preserved. No failed candidate is rebranded as a successful survival preset.

## The specific storage accounting mismatch

Existing partial harvesting limits a meal to **body headroom only**, although `storeHarvest` can legally retain excess in that member's own pouch. Whole-tile harvesting funds that pouch from overflow, so removing every overflow event also removes an important route into communal stores. The first partial candidate conserved field food but accidentally throttled pantry acquisition and structural funding.

The narrow correction is: allow a partial meal to fill **body room + actual own legal pantry room**, counting held cargo against capacity. Do not count remote/component wallets, future room or an imaginary food reward. Capture still rechecks the live storage route; if it breaks, excess is explicitly lost rather than credited. Whatever cannot be retained stays in the food tile. The conservation test balances body, real pouch, remaining food and operating costs. Whole-meal/default mode is unchanged.

This is separately frozen source `12e0bf0`, with a new six-run matched baseline/corrected-partial screen and the original guard unchanged. The old body-only records retain their old source; they are not rewritten. Fresh validation seeds 421451/421477/421499 remain reserved until one candidate qualifies. No simultaneous movement discount is included in the corrected-storage candidate.

### Corrected storage: screening passes, fresh confirmation fails

All six development runs completed: normalized hunger improves on all three seeds, pooled burden ratio .62267; aggregate bond-time ratio 1.60673; final population ratio 1.22161. Raw starvation deaths are 432 versus 421 because alive exposure is larger. The third development seed loses substantial bond-time, with most aggregate gains coming from the second. [All development records](research-results/energy-storage-screen-2026-12-14/STATUS.md).

Then six fresh matched runs on the reserved seeds, from the exact same clean uncached source, all completed. Baseline→partial hunger burdens: .31995→.12639, .41261→.25897, .67108→1.48708. Pooled burden **increases 91.25%**, failing the frozen gate despite two paired wins and 7.64% more aggregate bond-time. **No promotion.** [Fresh rejection, including the bad third seed](research-results/energy-storage-validation-2026-12-14/STATUS.md). The corrected capacity rule remains opt-in, not a demonstrated general survival fix.

The alternative capture-route cache reproduced a full slow-seed outcome digest exactly, but observed CPU rose from 647 to 686 seconds under different contention; no demonstrated speedup, so the cache was removed. [Technical replay](research-results/energy-cache-replay-2026-12-14/STATUS.md). It is neither an extra seed nor an electrical-power measurement.

Known approximation: reproduction food pressure and regrowth limits still count food tiles, rather than weighting fractional caloric contents. Thus a partly eaten tile can look like a whole food slot. No unbudgeted refill or new growth subsidy was added to hide that approximation. It remains a possible follow-up if measurements warrant it.

### A calorie-unit inconsistency, not just movement pricing

Founders recover 20 energy from a green/blue whole tile, but only 7 from red. New food is sampled 44% green, 32% blue, 24% red. The spawn-mix mean is therefore **16.88**, not 20. Yet reproduction pressure/capacity counts tiles equally, independent of color or remaining fractional contents. If the existing 2.5 units are interpreted as nominal 20-energy meals, a consistent spawn-mix conversion is `2.5 × 20 / 16.88 = 2.962`, approximately **3.0 actual tiles**. This independent code-level check was identified after the 3.0 dose had already been selected; it was not used to retune the dose against held-out results. It is a rationale for the new calibration, not proof of the original author's intended units.

Standing-food color mix, access and evolved digestion can differ from the spawn/founder assumption; the scalar is not an exact local calorie-flow forecast. Field income and old structural bonuses are separate. The experimental 3.0 margin does not manufacture food or discount maintenance: it changes the existing provisioning assumption/soft population pressure (nominal cap 294→245), preserving birth mutation, energy splits and age.

## Verification and handoff

Runtime calibration switches (startup; saved checkpoint configuration takes precedence):

| Variable | Unchanged default | Meaning |
|---|---|---|
| `GENESIS_PARTIAL_HARVEST` | `0` | `1` permits only a retainable meal, with the corrected own-pantry room calculation |
| `GENESIS_MOVE_COST_MULTIPLIER` | `1` | Bounded .5–1.5 scale applied once to the generated move cost; .85 was rejected here |
| `GENESIS_REPRODUCTION_FOOD_UNITS` | `2.5` | `3.0` was the separately tested provisioning calibration; independent confirmation rejected it |

No existing stable preset is silently edited. These controls do not make movement free, increase food energy, remove old age or turn on development support. Use a new checkpoint path for changed simulation code; never bypass source compatibility.

The conditional reproduction-margin fallback was withdrawn without running it when storage-aware harvesting passed screening. Its unused runtime flag/allowlist were removed; the considered plan remains in git history. It is not another active tuning knob.

After fresh storage rejection, the plan was explicitly amended: a separate, final exploratory provisioning comparison reuses the previously considered **3.0 food-unit dose**, with no combination of changes. Its development screen uses the old development seeds, but any independent confirmation uses new untouched 431451/431477/431499, never the spent 421xxx set. This is not a retrospective winner of the old experiment or a claimed preregistered rescue. The runtime flag is reintroduced for this specific new question. Same original guards; no further biological calibration after this one in this pass.

### Provisioning screen — modest improvement without a disappearing population

Six complete matched runs, source `a7ff0e4`, hash `224eaa7ed44f81daeece8d3a019c81ff61e810aeb0eb2242c932c6266c2672a4`. Only food units per organism change, **2.5→3.0**. Whole meals, movement 1, age 750, food nominal energy 20 and all other costs/supply remain unchanged.

| Seed | Hunger burden, baseline→3.0 | Raw hunger deaths | Bond-time | Final population |
|---|---|---|---|---|
| 713301 | 1.5007→1.3432 | 268→250 | 199,142→208,818 | 189→176 |
| 713317 | .7383→.6663 | 118→103 | 190,497→183,211 | 164→180 |
| 713333 | .5336→.3628 | 35→27 | 71,091→78,946 | 8→22 |

Pooled hunger burden falls **12.2%**, all three paired wins; raw hunger deaths fall **9.7%** (421→380); bond-time rises **2.2%** and final population **4.7%**. This passes the frozen exploratory gate. It is not yet independent confirmation, a proof of indefinite persistence, or spontaneously evolved intelligence. [All records and protocol distinction](research-results/energy-demand-screen-2026-12-14/STATUS.md).

New confirmation is run from clean frozen `a7ff0e4` source, not from a moving worktree. The final worktree's extra HTTP budget readout and UI hint do not change any simulation file; actor code remains byte-identical to the frozen model. An optional port-3004 illustration is fixed to first development seed 713301 before opening confirmation results, not selected as a validation winner. Its preset alone enables 3.0; the ordinary stable preset stays unchanged.

### New confirmation — rejected, no further tuning

All six new confirmation runs complete with audited identities and no failures/missing. Baseline→3.0 hunger burden: **1.16016→1.25824**, **.26740→.26740**, **.53273→.53273**. Two measured ties, one worsening; pooled burden **increases 8.5%**. Bond-time rises only .37% and final population falls 11.0%. This fails the same frozen gate. [All independent outcomes](research-results/energy-demand-validation-2026-12-14/STATUS.md). Do not pool developmental wins with these failures to manufacture a promoted winner.

The optional `npm run start:energy` preset is retained only as an explicitly labelled **failed research comparison**; it has not been started as the new live world. Do not deploy it as a proven improvement. The existing stable preset keeps 2.5 units, ordinary movement cost 1 and partial harvesting off. The two earlier local illustrations on ports 3002/3003 remain paused and untouched; no new port-3004 server was launched.

Energy fixtures cover blocked-attempt/idle billing, unchanged non-movement charges under the .85 scalar, partial-food mass preservation, real pouch funding, no extra full-body energy and cost/harvest settings persisting through reincarnation. Per-category expense/loss totals reconcile with existing whole-run counters. Default physical/RNG/carry parity and ecological regression checks pass. Final decisions are the explicit rejections above; no experimental preset is promoted or automatically started.

Final verification: default physical state/RNG/carry matches baseline `16e8952` at 400 ticks across a transition with nursery off/on; release suite and active partial speed/headless parity pass. The retired cache's full 2,000-tick outcome digest matches exactly, but no CPU gain was demonstrated and it was removed. Eight clean startup presets and the isolated provisioning env/reset/readout tests pass. All **37 recorded runs** are complete/audited (3 audit + 9 initial + 6 storage screen + 6 storage confirmation + 1 technical replay + 6 provision screen + 6 provision confirmation); repeated controls/replay are not additional independent seeds. The final simulation files are byte-identical to frozen `12e0bf0`/`a7ff0e4` actor code; later changes are HTTP readouts, preset/testing and documentation.

## Next justified implementation: repair the accounting, not another sweep

1. Declare every input/credit separately: new-world starting energy, food, field/gates and the existing facet-capital grant. Decide whether capital is paid from harvested food or a bounded external source; do not hide it outside the income budget.
2. Settle operating costs against all same-tick income/rescue, or record unpaid demand explicitly; do not quietly erase a negative balance and then credit later income as if no bill remained. Preserve the existing behavior as an explicit comparison until this change is tested.
3. Express provisioning in remaining, metabolically usable food quantities—not full-tile counts regardless of red caloric yield or partial remnants. Distinguish standing food from renewable/local accessible supply; a single global margin is only an approximation.
4. Add exact small conservation/affordability tests before recalibrating costs or attempting memory/rewards again. The present matched ecological results are exploratory n=3, not a closed-energy proof, 24-hour certificate, learned intelligence or hardware power saving.

Those accounting choices change the model more fundamentally than this user's requested small-number calibration. They are proposed for the next pass, not silently implemented or advertised as already solved. All raw failures, optional switches and the preserved baseline remain available locally.
