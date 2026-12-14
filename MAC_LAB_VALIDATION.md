# Mac laboratory validation — 14 December 2026

Branch `codex/mac-evolution-lab` builds on local accounting work based on `7b21eab`. No user research output or unrelated handoff files are included in this change.

## What was actually tested

- Eight short live cycle transitions: distinct, bounded behavioural recipes; fixed resource budgets; different world seeds; bounded top-three archive; exact selection-RNG continuation after checkpoint restore.
- A 1,200-tick headless lab run (seed 160104): 17 organisms/21 bonds at tick 1,000, then 40 organisms/47 bonds 200 ticks into the next world. No unpaid operating debt survived tick boundaries; actor accounting residual stayed below 1e-6. The next recipe mutated reshape sensitivity from .10111 to .07611. This is an operational smoke/soak test, **not evidence of improved survival over controls**. Reproduce: `node scripts/soak-mac-lab.mjs`; raw generated output is in ignored `data/mac-lab-test/soak.json`.
- Strict accounting fixtures: late receipts settle prior actor costs, unfunded death costs remain visible, facet capital has a matching body debit, lossy loop transfers conserve the tested assets, and pending debt restores exactly.
- Isolated HTTP startup/reset test: strict mode remains selected, endpoint/viewer report it, prices unchanged, no development subsidy.

The prior three-seed, 1,200-tick accounting comparison was mixed: bond-time legacy→strict was 44,894→52,526; 39,595→46,681; 121,617→41,977. Starvation deaths were 7→9; 14→13; 79→16. It did not establish a general survival improvement. Strict accounting is a correctness choice, not a selectively promoted fitness winner.

## Scope and caveats

This does not rewrite arbitrary algorithms/code autonomously. It mutates two local behavioural coefficients and existing organism/resource-policy traits. Genome mutation and phenotype construction are existing mechanisms. Costs, energy yields, field generation budget and lifespan are not optimized away. Founder seeding and replenishing environments remain external sources.

Online recipe selection uses a heuristic normalized score, different world seeds and carried starting populations, so rankings are exploratory and confounded. Matched fresh-world multi-seed replay of archived champions is the next scientific validation step; do not interpret one attractive canvas as learned intelligence.

The Node application and generated launchd configuration are tested on the current Windows host. Actual Apple Silicon execution, launchctl registration, login restart and Mac sleep settings must be checked on the target Mac. Node 24 is required; no macOS-specific native dependencies are used. Logs/checkpoints are local; deployment is loopback-only and has no remote authentication.
