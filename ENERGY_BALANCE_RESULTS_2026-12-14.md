# Energy balance — measured costs, waste and bounded adjustments

Local branch `codex/energy-balance`, based on preserved `codex/urgent-food-delivery` at `055a6bc`. Work begins approximately 00:15 Asia/Dhaka, 14 December. No remote push. Stable defaults remain unchanged while candidates are evaluated.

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

Known approximation: reproduction food pressure and regrowth limits still count food tiles, rather than weighting fractional caloric contents. Thus a partly eaten tile can look like a whole food slot. No unbudgeted refill or new growth subsidy was added to hide that approximation. It remains a possible follow-up if measurements warrant it.

## Verification and handoff

Runtime calibration switches (startup; saved checkpoint configuration takes precedence):

| Variable | Unchanged default | Meaning |
|---|---|---|
| `GENESIS_PARTIAL_HARVEST` | `0` | `1` permits only a retainable meal, with the corrected own-pantry room calculation |
| `GENESIS_MOVE_COST_MULTIPLIER` | `1` | Bounded .5–1.5 scale applied once to the generated move cost; .85 was rejected here |

No existing stable preset is silently edited. These controls do not make movement free, increase food energy, remove old age or turn on development support. Use a new checkpoint path for changed simulation code; never bypass source compatibility.

The conditional reproduction-margin fallback was withdrawn without running it when storage-aware harvesting passed screening. Its unused runtime flag/allowlist were removed; the considered plan remains in git history. It is not another active tuning knob.

Energy fixtures cover blocked-attempt/idle billing, unchanged non-movement charges under the .85 scalar, partial-food mass preservation, real pouch funding, no extra full-body energy and cost/harvest settings persisting through reincarnation. Per-category expense/loss totals reconcile with existing whole-run counters. Default physical/RNG/carry parity and ecological regression checks are being verified before handoff. Final results and runtime decision will be added after the corrected-storage screen.
