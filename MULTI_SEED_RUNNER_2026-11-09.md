# Stage 2: bounded, resumable multi-seed evaluation

9 November 2026. Branch: `codex/genesis-consolidation`. Stage 1 reference commit: `35f72c8`.
This is research infrastructure, not a new survival rule or communication mechanism. It does not change the public server, presets, checkpoint format or simulation physics. The existing research runner/API remains available; this new harness runs independently through the CLI.

## Start small

Use Node 24 from the repository root:

```bash
npm run test:batch
npm run batch -- --manifest config/batches/runway-pilot.json --out data/batch-pilot --workers 1 --max-jobs 1
# Continue the same batch, skipping its completed runs:
npm run batch -- --manifest config/batches/runway-pilot.json --out data/batch-pilot --workers 2
```

Default is **one worker and screening seeds only**. Each worker owns an independent world; one world's mutable tick is never split among threads. A bounded pool reuses workers, with a maximum of four, further limited by the manifest and available host parallelism. The included templates cap at two workers. Do not run CPU-heavy batches on a busy public-demo host without resource monitoring; parallelism is not automatically a speedup or an energy saving.

`--max-jobs N` deliberately stops after N newly scheduled runs, allowing small pilots and resumable chunks. It does not silently alter horizons or seeds. `--max-jobs 0` validates/plans without executing. `--block validation` explicitly requests held-out seeds; `--block all` requests both blocks but still reports them separately. Do not use held-out results for parameter selection and then describe them as independent validation.

## Manifests and scope

A versioned JSON manifest declares the research question, profile, seed blocks, control/treatments, explicit bounded parameter overrides, horizons, cycle length, sample interval, primary outcome and resource limits. Unknown settings, unsafe paths, duplicate/overlapping seeds and unsupported treatments are rejected rather than ignored.

- `config/batches/runway-pilot.json`: three already-used development seeds, control versus the 60-tick reproduction forecast, 1,200 ticks. Two additional validation seeds are declared but not run by default. This is an infrastructure pilot across a cycle boundary, not evidence of general survival improvement.
- `config/batches/runway-screen-30.json`: prospective 30-screening/10-validation-seed template at 2,000 ticks. This file is a capability/example, **not evidence that 30 or 40 seeds were executed**.
- `config/batches/continuity-soak.json`: 10,000-tick control template, spanning multiple reincarnations. It is not automatically launched and has a larger explicit per-job timeout. Verify infrastructure on a small job before launching it.

All current treatments start with the same explicit stable pantry/circulation/contact-harvesting ecology. Overrides are applied before the initial recipe; actual initial and final configurations are saved. Only known, allowlisted parameters are supported. New messaging/evolution parameters require an explicit future code/allowlist change; a manifest cannot execute arbitrary code.

Horizon jobs are independent runs, not repeated observations counted as independent seeds. A shorter run and a longer run agree at common sampled ticks. The final tick is reported before another reset, consistent with the preceding comparison scripts.

## Output, provenance and resume

An explicit output directory contains:

- `batch.json`: immutable manifest identity and code/Node identity, requested blocks and invocation audit trail (worker counts, Git commit/branch/dirty paths, start/end times).
- `runs/<job-id>.json`: one atomic result per seed/treatment/horizon; effective settings, samples/state digests, cycle transitions, outcomes, runtime costs and attempt history. Failures remain explicit records.
- `summary.json`: per-block/per-horizon treatment means and paired treatment-minus-control effects, including missing pairs and failed runs.

Job IDs derive from the canonical manifest and job description. Results have content digests. Resume checks the complete manifest, normalized simulation/harness/CLI source fingerprint, exact Node version, job fields and saved result integrity. Source/manifest/Node mismatches or corrupt records fail rather than silently mixing studies. Git metadata is recorded, but source hashes identify actual code, including uncommitted code. Unrelated local research output is not treated as simulation code.

Completed results are not re-executed or rewritten. Interrupted active jobs restart **from the beginning**; this stage resumes the batch, not partially completed individual jobs. Stage 1's world checkpoint machinery is not yet wired into mid-job recovery. Temporary unfinished files do not count as completed results.

`--retry-failed` explicitly retries saved failed jobs while retaining prior attempt information. Without it, they remain failed, not quietly retried until favorable. The CLI exits nonzero when the requested study contains failed results, including failures saved by a previous invocation. Deliberate partial batches report `complete:false` and remaining/missing counts rather than claiming completion.

Ctrl+C requests cancellation, terminates active workers and preserves completed results. A lock permits one runner per output directory. After an abrupt crash, `--recover-lock` can remove a recognized local lock only if its owner PID is no longer alive. Never use concurrent recovery attempts. A live, foreign-host, unknown or malformed lock requires operator inspection; the harness does not kill another process or delete its results. Retain failed/corrupt files for diagnosis instead of using destructive cleanup.

Resource limits include worker concurrency, a per-job wall timeout and worker old-generation heap limits. These are not OS-wide memory/RSS caps. Worker exits, exceptions and timeouts are recorded as failures; disk/provenance errors stop the batch. Atomic files are synced before rename; filesystem/power-loss guarantees depend on the host. Back up important studies separately.

## Determinism and measurement

Tests compare full outcome objects, sampled state digests and final state across one versus two workers and resumed batches. Hashes use a typed graph representation that preserves Maps/Sets, collection/object iteration order, aliases, undefined/BigInt/non-finite values and RNG state. Opaque V8 checkpoint bytes are **not** a canonical semantic state hash: equal values can have different wire representations after JIT warmup. State canonicalization does not round floats or hide differences in physical values.

Runtime timing, thread CPU and sampled worker heap are separate from deterministic ecological outcomes. Worker reuse, scheduling, JIT and GC influence those costs. Heap samples are not true peak RSS; thread CPU is not wall time or measured electrical energy. Observation and hashing have costs, so this is not a benchmark of the bare simulation kernel.

Pantry conservation and circulation transport-loss identities are checked, with residuals recorded. These checks are not a proof that every legacy energy path in the entire simulation has been formally verified. Birth/death/food-use/expense counters are accumulated per tick across resets without counting carried/newly seeded members as ordinary reproduction.

## Structural continuity: beyond final bond counts

Observer-only stable IDs survive actual member/edge carry-over despite ordinary world ID remapping. They do not affect sensing, rewards, reproduction or routing. Regression tests compare an observed run against the same ecology without the observer.

Track live, adjacent, non-dormant components of at least three members. A lineage continues only with an unambiguous one-to-one match, at least one shared edge, and member-set Jaccard overlap >=0.5 with its previous component. Ambiguous merges/splits start new lineages rather than assigning an immortal identity to whichever fragment looks best. This is an authored conservative measurement definition, not an organism capability or proof of a collective self.

Report longest observed lineage duration, active/ended lineages, founder replacement within a continuing group, and the stricter count of continuing lineages whose original founders have **actually died**. Removal during a world reset does not count as physical death. Finite-horizon lifetimes are right-censored; a long-lived lineage at the endpoint is not proof of indefinite survival. Counts of groups/lineages are not independent experimental replicates.

Longest edge retention includes dormant bond records; active component continuity does not. Motif lifetime uses the existing bounded closed-loop detector, not all possible graph cycles. Additional outcomes include integrated bond-ticks, final population/bonds, total/age/starvation deaths, actual pantry feeding/upkeep, recorded expense/loss and cycle carry. Small examples of founder-outliving events are bounded; total counters are not derived solely from those examples.

## Statistics and interpretation

Pair treatments by seed within each block and horizon. Report mean differences and descriptive percentile bootstrap 95% intervals from 2,000 fixed-RNG seed resamples. At n<2, do not produce an interval. Missing/failed pairs are disclosed and not imputed. Screening and validation are not pooled; repeated ticks and worker count do not increase the sample size.

Three development seeds are not strong validation; even 30 is not a magic threshold. These intervals have no multiple-comparison correction, and small/degenerate samples can give misleadingly narrow intervals. The manifest's primary metric is declared before runs; secondary outcomes and all failures remain visible. Better final bonds, reduced population or fewer hunger deaths alone do not establish better continuity, useful computation or intelligence.

## Verification gate

`test/batch-runner.mjs` covers schema/parameter validation, typed state/alias identity, short/long prefix parity, observer non-intervention, serial/parallel equality, completed-job resume/no rewrites, held-out blocks, result tampering, explicit failed-job retry, cancellation/resume, live/stale locks, real worker timeouts and structural founder-death/split/merge fixtures.

The small pilot and its measured results will be recorded below after execution. Do not infer that templates have run. The next stage is the separately controlled local-messaging experiment, not automatic parameter tuning or deployment.
