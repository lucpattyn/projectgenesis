# Experience-memory session — evidence and handoff

Status: evaluation in progress. Authorized session: 13 December 2026, 15:30:46–18:30:46 Asia/Dhaka (09:30:46–12:30:46 UTC). Hard stop at three hours. Local branch `codex/experience-memory-loop`, baseline `16e8952`; no remote push/deployment.

## Scope

Add a small acquired local model to the existing paid ecology, then separately test diluted child inheritance and paid direct-neighbour exchange. The actor predicts continuing local viability after real support, not an abstract reward from an omniscient supervisor. Only otherwise legal paid offspring choices can be biased. See [mechanism and switches](EXPERIENCE_MEMORY_GUIDE.md) and [preregistered sequence/gates](EXPERIENCE_MEMORY_SESSION_2026-12-13.md).

All ecological treatment arms enable the previously developed **paid pantry nursery**, including the arm called `off`. Here `off` means **experience memory off**, not all ecological features off. These are tests of memory conditional on that fixed capability. They are not comparisons against an unconditional development subsidy or the published stable preset with nursery off.

## Controlled learning tests

The laboratory supplies identical actual transfers and externally controlled partner availability; it is not a survival experiment. After 56 delayed feedbacks, truthful prequential prediction MSE was 0.221067 versus 0.274556 for a mean-only predictor. The model changed choices and reversed its preference when outcomes reversed. Both truthful/permuted conditions paid 0.56 in matched admission fees. The permuted model's 0.220585 score is against its **mismatched labels**, not truthful prediction accuracy.

Cold descendants made 0 changed choices without inheritance, 266 with a weak aligned prior and 0 with a scrambled prior in 10,000 controlled choice attempts. This demonstrates transferable contextual ranking, not that 266 children were born or survived. Further tests cover memory decay, actual paid sharing, no hearsay teaching authority, edge replacement, unaffordable fees, queue bounds, pending-credit checkpoint replay and cycle safety. The corrected actuator test proves a learned anchor replaces an existing eligible anchor at the same paid seed budget, without a free third connection.

## Original sparse-admission screen — complete, no improvement

Frozen source `1581f6e`, source hash `f0c40aba0d8b77dc5ba63d99826caefb3ef56763cb6dc74bbc0697cec45a317d`; Node v24.14.1. Three seeds × four arms × 2,000 ticks = 12 completed runs, zero failures. Each run crosses one 1,000-tick world transition.

| Seed | Memory off: longest / bond-ticks / hunger deaths | Observe, learn and permuted: longest / bond-ticks / hunger deaths | Learn changed plans / lessons |
|---|---|---|---|
| 713301 | 716 / 199,142 / 268 | 716 / 199,137 / 268 | 1 / 59 |
| 713317 | 1,251 / 182,432 / 103 | 1,178 / 187,211 / 119 | 0 / 22 |
| 713333 | 1,081 / 228,664 / 283 | 1,074 / 225,788 / 282 | 1 / 27 |

Learning equalled observation-only physically on every seed, and did not earn promotion. Observation fees changed trajectories relative to off; tiny fees are not ecologically inert. Feedback was sparse, and the later actuator audit identified proposals that could be ignored. These records are diagnostic, not evidence that a fully actuated memory policy improves survival. [Complete raw archive](research-results/experience-memory-local-screen-2026-12-13/STATUS.md).

## Ordinary-transfer prototype — retired, incomplete

Source `a979c73`, source hash `a103d8cc7cc480c893ae2a433335a209e2a184eec4142fcec873e0b5c3d6fb3b`. Ordinary configured body-flow quanta provided early real experiences. Four seed-713301 records completed; 20 planned jobs have no completed outcome. The two in-flight inheritance jobs were stopped for the wiring defect without reading their outcomes.

Observe/learn/permuted each had longest lineage 684, 209,901 bond-ticks, 322 hunger deaths and 1,121 completed lessons; learn/permuted proposed 21/22 altered plans but remained physically identical to observation-only. Ordinary renewal independently chose its own anchor. That is why proposal counts were not treated as enacted decisions. The predictor also did not beat the cheap mean on this seed; more observations alone are not enough.

The archive retains completed records, original metadata and its stale partial summary, explicitly labelled. Do not impute missing outcomes or combine this source with corrected trials. [Prototype status](research-results/experience-memory-ordinary-prototype-2026-12-13/STATUS.md).

## Two-anchor actuation prototype — retired, incomplete

Frozen source `e2a57cc`, hash `0d6c25bf4ee2fb3237fcffd92d1974c3790498e90b5697082ea57e56cee90a9b`. Four seed-713301 records completed, 20 missing; two inheritance jobs were stopped unread. Its off/observe controls exactly reproduced the preceding source. The two-anchor action worked in the fixture but the active run still enacted zero choices: common births fund a single parent link instead, so there was no applicable alternative on that path. This is an action-opportunity limitation, not a favorable survival result. Data remain diagnostic and are not pooled with the final mechanism.

## Final commitment-level screen — running

Frozen mechanism `c5b2995`, manifest `config/batches/experience-memory-commitment-screen.json`. Ordinary choices occur at the actual paid seed commitment; the single parent-link allocation can fund an eligible adjacent existing mentor instead, without adding energy or another seed. The two-anchor action similarly chooses a paid second anchor. Ordinary positions stay at their baseline ordering. End-to-end cold/trained × one-/two-anchor tests prove the actual recipients and unchanged investment.

Nine arms: off, observe, learn, permuted, random, inherited, scrambled, shared, inherited+shared; three original screening seeds, 2,000 ticks, at most three workers. Random ignores value ranking at a bounded confidence-limited opportunity, distinguishing a mentoring capability from useful experience content. Dynamic switching/traffic need not match after policies diverge. The initial 400/650-tick integration probes confirm real lessons/inherited priors/sharing and ledgers, but have not yet shown enacted choices or ecological gains; they are not positive survival results.

Untouched held-out seeds reserved for a frozen candidate and relevant controls: 983451, 983477, 983499. These have not yet been run. All earlier reserved sets remain unopened. No favorable validation result will be used to retune this frozen mechanism. The declared screen gate still applies; a surviving child at 50 ticks is not automatically a continuously bonded child.

## Integrity and safety checks completed

- Memory-off replay matches baseline `16e8952` at 400 ticks across a world transition, with nursery both off/on: full visible physical state, ecological RNG and controller state.
- Controlled local learning, reversal, weak/scrambled inheritance and paid sharing tests pass.
- Active ordinary-learning checkpoint replay spans a cycle and observes 133 real feedback events in one world; pending credit and private RNGs restore exactly.
- Release suite passes, including conservation/routing, paid circulation/renewal, occupancy, speed parity and five clean demo startups.
- Consolidation/checkpoint/viewer/persistent-server, batch runner, paid messaging, resource-policy and reserve-access tests pass.
- Archived 12 + 4 completed records pass canonical record, outcome, manifest and source-identity audits. No old raw outcomes were edited.

The stable port-3000 and paid-nursery port-3001 worlds were temporarily paused, not reset, to release CPU. Their states must be resumed at handoff. Optional memory canvas uses port 3002; final preset and startup status will be recorded after evaluation. User-owned research JSON and unrelated handoff files remain untouched. No remote push is authorized.

## Reproduction / audit

Use the pinned revision and Node v24.14.1 for exact batch identity; later code intentionally cannot resume an old fingerprint silently.

```powershell
npm run test:experience-memory
npm run test:release
npm run test:batch
npm run test:consolidation
node scripts/audit-experience-results.mjs research-results/experience-memory-local-screen-2026-12-13 research-results/experience-memory-ordinary-prototype-2026-12-13
node scripts/report-experience-memory.mjs research-results/experience-memory-local-screen-2026-12-13
```

Results are small exploratory seed comparisons, not proof of intelligence, image understanding, indefinite survival or hardware energy savings. Structural lifetimes can be horizon-censored; deaths exclude cycle removals. Longer normal-evolution soaks change later environmental recipes and are not equal-input causal comparisons. CPU is computation cost, not watts.
