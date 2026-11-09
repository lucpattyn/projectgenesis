# Stages 4 and 5: measure complexity, then vary one decision

Branch: `codex/genesis-consolidation`. These are opt-in experiments, not a replacement of the published demo. Source, raw outputs and interpretation are separate. No live preset is changed.

## Stage 4 — targeted ablation and interaction

The world already contains gates/discovery, body energy sharing, component reserves, paid maintenance, loop circulation/closure, reproduction/runway, renewal/reshaping, pantry saving/reuse, contact harvesting, environmental cycling and carry-over. Development-support settings and selected recipes must be read from each recorded actual configuration; they are not inferred from a screenshot. Paid local messaging is another experimental mechanism, off in this study.

The first tractable factorial is contact harvesting × fast-loop circulation. Both affect local energy access but might complement one another. `config/batches/ablation-screen.json` predeclares four arms, three prior screening seeds and 2,000 ticks across two worlds. Primary outcome is bond-time; hunger deaths, lineage continuity, pantry funding, operating expense and thread CPU are secondary. This is not an exhaustive ablation of the entire engine.

Run:

```powershell
npm run batch -- --manifest config/batches/ablation-screen.json --out data/ablation-screen --workers 2
node scripts/analyze-factorial.mjs data/ablation-screen
```

The analysis validates record hashes and matched arm identity, excludes incomplete seed quartets explicitly, and reports conditional effects plus the interaction `both - no-contact - no-circulation + neither`. Seeds, not ticks, are replicates. Runtime costs are not watts; ratios use actual simulated operating expense and are descriptive, not a complete global energy ledger.

Simplification gate: nominate a lean *preset*, then validate against reference on untouched seeds/environments and a longer soak, including founder replacement and cost. Do not delete code, hide failures, or change defaults from this small pilot. Mixed interactions mean keep mechanisms switchable. Module extraction must preserve parity. All 12 runs completed: interactions were seed-dependent and no uniformly non-regressing simplification was demonstrated. See `CONSOLIDATION_RESULTS_2026-11-09.md` for raw evidence, measured results and the open acceptance gate.

## Stage 5 — a bounded inherited saving policy

One trait controls the fraction of an eligible surplus meal saved in the existing pantry: default bounds 0–0.30. It does not create food, force a loop, label a successful shape, alter conservation, pay a reward, or grant reproduction. Existing capacity and protected survival/reproduction budgets still apply; ordinary pantry reuse pays hunger and maintenance as before.

This is an explicit quantitative heritable locus **in addition to** the existing prime genome, not evidence of a newly evolved prime capability. Founder variation and small child mutations use a separate seeded/checkpointed RNG. Natural differential survival/reproduction plus the already-existing cycle parent selection are selection pressures; the latter is an authored evaluator and must not be described as purely emergent selection. Carried members keep their traits unchanged. Existing elite-derived newcomers inherit a bounded variant without increasing their original energy allocation.

Modes:

| Mode | Founders | Offspring |
|---|---|---|
| `off` (default) | no trait | old global saving fraction |
| `fixed` | existing 0.15 | 0.15 |
| `evolved` | uniform within bounds | parent ± bounded mutation |
| `resampled` | same initial variation | independent redraw; inheritance disabled |
| `inherit-only` | same initial variation | exact parental value; mutation disabled |

All active modes draw equally from the independent policy RNG for the same demographic schedule. They do not consume extra ecological/genome RNG draws. Changing behavior can change demography; subsequent traffic, birth counts, costs and RNG positions are therefore not guaranteed equal across treatments.

Defaults: mutation probability 0.10, additive step at most 0.03. These are authored search bounds, not learned physical laws. No hyperparameter search has been performed. `GENESIS_RESOURCE_POLICY=evolved` enables an optional server experiment; reliable/adaptive pantry saving must also be enabled or startup rejects it. Leave it absent/`off` for the prior demo. Source changes invalidate older strict checkpoints: use a new checkpoint path rather than overwriting the old one.

```powershell
npm run test:resource-policy
npm run batch -- --manifest config/batches/resource-policy-screen.json --out data/resource-policy-screen --workers 2
```

The first screen predeclares three new screening seeds × four modes × 1,200 ticks. `initialPolicies`, per-sample/final distribution summaries (mean/min/max), ordinary/cycle inheritance counts, effective mutations, costs, actual configs and state digests are saved. All 12 runs completed. Evolved saving produced 20 mutations but had less bond-time than fixed 15% saving in every seed; it remains off by default. See `CONSOLIDATION_RESULTS_2026-11-09.md`. Separate held-out seeds are declared but were not run. A mean trait shift alone is not adaptation: compare evolved against fixed, resampled and inherit-only, examine reproduction/carry exposure, and require fresh environments and a longer horizon before claiming improvement. Wall/CPU cost includes the evolutionary run; there is no separate offline training yet.

Tests cover equal founders, bounded mutation, actual paid storage phenotype, inheritance-disabled controls, independent RNG, checkpoint continuation, carried traits, cycle offspring and fixed/off physical parity. Neither fixture success nor policy variation establishes intelligence or generalization.
