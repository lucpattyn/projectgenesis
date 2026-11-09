# Genesis consolidation: five gated stages

Started 9 November 2026. Branch: `codex/genesis-consolidation`.
Reference release: `genesis-demo-2026-10-24`, commit `f512536fbefd066ab0e2739855e916ee322c0958`.

Latest measured handoff: `CONSOLIDATION_RESULTS_2026-11-09.md`. Stages 3–5 are implemented and screened (36 runs); default-promotion, simplification and generalization gates are not met. Do not confuse completed experimental work with proven ecological improvement.

Preserve the published tag and the unrelated local research output/handoff. Do not push or replace a deployed preset without explicit publication authorization. This work improves infrastructure before introducing ecological mechanisms. No new survival benefit is claimed from infrastructure changes.

## 1. Checkpoints and smaller viewer updates — implemented and verified

- Versioned, checksummed, atomic checkpoints, a previous-file recovery copy, explicit opt-in startup resume, periodic saves and graceful shutdown.
- Persist actual world/organism/controller state, aliases, Maps/Sets, RNG position, inventories, custom fields and history—not the presentation snapshot.
- Reject corrupt/incompatible checkpoints; never silently seed a new world when a requested resume fails. Document code compatibility, bounded crash loss and saved settings precedence.
- Prove resumed/uninterrupted trajectories match, including a cycle transition, and saving has no physical/RNG effect.
- Preserve `/api/state` for research. Add a smaller viewer projection, selected-organism detail and HTTP compression; measure payloads and check renderer/inspector compatibility.
- No WebSocket rewrite, WebGL rewrite, biological parameter changes or whole-engine refactor in this stage.

Acceptance: deterministic resume and crash recovery tests; existing release/parity tests; HTTP viewer/compression/startup tests; measured representative raw/compressed payload sizes. Keep the existing demo running while using isolated test processes.

Result: new checkpoint/viewer/process-restart tests passed, including independent environmental RNG, actual grown-structure carry, corrupt-file recovery and saved-preset precedence. Existing release/accounting/rendering/speed-parity suite passed. The stage-1 250-tick fixture went from 780,629 raw full-state bytes to 376,892 viewer bytes, or 41,396 viewer+gzip bytes (full+gzip: 65,389). See `CHECKPOINTS_AND_VIEWER_2026-11-09.md`. No CPU/energy-saving or biological improvement claim. Later-stage status is recorded below.

## 2. Reusable multi-seed evaluation — implemented and verified

- Build a bounded worker/process pool around independent seeded simulations. Never parallelize one world's mutable tick across workers in the first implementation.
- One manifest declares treatments, seed blocks, tick horizons, parameter values and research question. Record code identity, run configuration, costs, failed runs and raw results.
- Separate screening seeds from held-out validation. Summarize paired differences and uncertainty, not only pooled totals; compare serial/parallel trajectories exactly.
- Support multi-cycle/10,000-tick soak runs and structural lineage/founder replacement, not just final bond counts. Limit resource usage and keep batch work separate from public viewing.

Acceptance: worker-count invariance, restart/resume of completed batch jobs without duplicate runs, deterministic results and an honest small pilot before costly validation.

The harness and regression tests passed; see `MULTI_SEED_RUNNER_2026-11-09.md`. Tests verify worker-count/prefix identity, observer non-intervention, resume, explicit failure/retry/cancellation, locks/timeouts and founder-death/ambiguous lineage handling. A six-job 1,200-tick development-seed pilot completed without failures; re-invocation skipped all six. A fresh serial 1,200-tick run matched its parallel counterpart's complete deterministic outcome. The pilot showed no meaningful reproduction-policy survival improvement, but detected founder-outliving continuity under the observer definition in two seeds. Held-out validation, the 30-seed screen and the 10,000-tick soak are not yet executed.

## 3. Narrow messaging experiment — implemented and screened; primary benefit gate not met

Follow `NEXT_STEP_LOCAL_COMMUNICATION_2026-10-24.md`: paid one-hop hunger requests, bounded state, temporary reverse routes and real pantry delivery. First prove delivery without reinforcement. Disable the centralized remote-demand gradient consistently in all new treatments; retain the release reference separately. Compare local-only, real messages and cost/traffic-controlled irrelevant messages. Add feedback only after content has demonstrated usefulness. No extra energy or learned-intelligence claim.

Acceptance: timing/ownership/loss/expiry/death/cycle tests; evidence that actual content improves an agreed outcome after costs; fresh-seed validation. If negative, report it and retain the released behavior rather than tuning around a favorable picture.

Implementation and deterministic fixtures passed; see `LOCAL_MESSAGING_2026-11-09.md`. All 12 four-mode screening runs completed on immutable stage-3 source. Real content delivered more useful tagged food than shuffled, but real messaging increased hunger deaths versus local-only on all three screening seeds. Costs/content-dependent survival benefit gate not met; no default/reinforcement change, and held-out validation not run. Later ablations/policy evolution remain separate experiments.

## 4. Ablation, interaction testing and simplification — targeted experiment implemented

- Inventory active mechanisms and costs. Use the batch harness for matched ablations and important pairwise interactions.
- Predeclare outcomes: useful work, survival per cost, lineage continuity, hunger/age deaths, bond-time and computational overhead.
- Do not automatically remove a mechanism based on one seed or one-at-a-time failure; complementary mechanisms may interact.
- Disable unhelpful complexity in experimental presets first. Remove code only after tests, reproducible evidence and preserved historical versions. Extract modules incrementally behind parity tests, not a simultaneous giant refactor.

Acceptance: simpler documented preset with no hidden subsidy and no demonstrated unacceptable regression on held-out tests. Mixed results remain mixed.

First targeted 2×2 contact-harvesting/circulation screen, hash-validated paired interaction analysis and its tests are implemented. All 12 runs completed; interactions and cost outcomes were seed-dependent. Evidence/pruning gate remains open, with no deletions/default changes. Do not claim an exhaustive engine ablation or remove mechanisms at three screening seeds. See `ABLATION_AND_RESOURCE_POLICY_2026-11-09.md` and the measured handoff.

## 5. Evolve selected behavioral parameters — bounded saving policy implemented

- Choose a small number of measurable decisions, such as donation willingness, surplus allocation or forwarding effort, based on preceding results.
- Inherit bounded variants locally, mutate with seeded RNG, and charge all action/maintenance costs. Do not evolve conservation laws, safety bounds, evaluator answers or free-energy sources.
- Compare evolved policies against matched fixed policies and shuffled/inheritance-disabled controls on held-out environments. Count search/training cost and test-time cost separately.
- Verify selected behavior rather than merely selected founder luck, population size or externally subsidized survival. Delay new prime labels/curricula until a concrete task needs them.

Acceptance: repeatable adaptation/generalization beyond fixed-rule and selection controls. Otherwise retain a falsifiable research result, not an intelligence claim.

An opt-in surplus-saving locus has bounded seeded mutation, ordinary/cycle inheritance, fixed/resampled/inherit-only controls, recorded distribution summaries and independent checkpointed RNG. Tests passed for local phenotype/conservation, bounded inheritance, checkpoint/carry and fixed/off physics. The 12-run fresh-screening-seed pilot completed: evolved saving had less bond-time than fixed saving on all three seeds. Adaptation/generalization gate is not met; held-out seeds were not run. Default remains off. See `ABLATION_AND_RESOURCE_POLICY_2026-11-09.md` and the measured handoff.

## Execution policy

Work in this order, with a compact result/handoff at each gate. Do not let a later ecological experiment obscure an infrastructure regression. Keep research measurements, publication and live deployment separate. No live server reset is necessary just to plan or test these stages.
