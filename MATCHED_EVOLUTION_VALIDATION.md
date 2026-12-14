# Matched recipe validation

Deploy `codex/mac-validated-evolution`. Same Mac setup as [the deployment guide](MAC_LAB_DEPLOYMENT.md); `GENESIS_LAB_VALIDATION=1` enables this mode. This is a bounded parameter-search/evolution experiment, not autonomous source rewriting or proof of intelligence.

## Feedback after each cycle

1. A completed 1,000-tick cycle queues its candidate coefficients against its recorded parent.
2. One background worker tests three fresh seeds. Within each seed the two worlds use identical starting positions, genomes, energy, terrain/food and RNG state (verified by an opening digest). No live carried organisms or live private memory are imported.
3. Both run 1,000 ticks with the same energy rules and evolved saving-policy mechanism. Only the candidate's reshape sensitivity/sharing rate differ. Evaluation assets never enter the canvas world.
4. Promotion requires >5% aggregate bond-time gain, an absolute gain >1 bond-tick, wins on at least two thirds of seeds, hunger no more than +0.1 deaths per 1,000 member-ticks, operating expense/member-tick no more than +5%, and gate completions/member-tick at least 95% of the parent's rate. Zero-work parents do not impose a positive-work minimum. These are engineering guardrails, not statistical significance tests.
5. A non-losing candidate which passes guardrails but lacks convincing gains is uncertain; it can receive three additional seeds. All six pairs then count. Otherwise it is rejected. A test against an obsolete champion cannot overwrite a newer champion (`stale-parent`).
6. Only the validated champion seeds later recipe mutations. A quarter explore a wider bounded parameter value; the rest make local changes. No winner means retaining the prior champion—not automatically selecting the prettiest live cycle.

The initial reference is explicitly **unvalidated** baseline coefficients (.08 reshape sensitivity, .6 edge flow). Promotion means better under these sampled criteria, not universally optimal survival. Online tests consume fresh seed blocks per job; broader withheld horizons/environments are still needed. Asynchronous completion affects when the live world receives a new champion, so this is not a wall-clock-independent replay of the entire service.

These tests benchmark preset fresh-world environments; they do not replay a custom live uploaded image or import live private memories. Image-specific generalization needs a separately declared evaluation set.

## Resource and recovery limits

One worker, 384 MB V8 old-space limit, a 100 ms pause every ten ticks, fifteen-minute timeout/job; no hard process CPU quota. At most four pending jobs (in-flight remains queued), twenty-four recent decisions, and one additional round for uncertain cases. If experiments fall behind, extra cycle candidates are counted as skipped rather than creating an unbounded queue. Three worker failures mark an error without promotion. Restart retains champion, queue, seeds, prior-round results and search RNG. In-flight work is replayed from its start. Shutdown terminates the worker before final checkpointing. Evaluation and simulation code are fingerprinted together; incompatible checkpoints fail closed.

Inspect `/api/state` → `reincarnation.validation`: champion, queued candidates, skipped count, paired results, decision and guardrails. `data/mac-lab/evaluations.jsonl` preserves rotating audit summaries. Existing unvalidated live-score archives cannot bypass this selector. Individual organism genetic/saving inheritance is still ecological evolution; this validator does not certify each individual's learned trait.

The small canvas configuration hint also shows the recipe parent, queued evaluation count and latest decision. Cycle journals and evaluation journals follow the selected checkpoint directory, keeping isolated trials separate.

## Verification

`npm run test:lab` tests exact identical-trait controls, matched initial worlds, no live-world asset/RNG mutation, all promotion guardrails, uncertain retry, bounded queues, validated-only parent selection and checkpoint restoration, as well as prior accounting/cycle fixtures.

`node scripts/validate-lab-candidate.mjs` runs the actual paced worker for three seeds × parent/candidate × 1,000 ticks, writing ignored `data/lab-validation-test/result.json`. A rejection is a valid outcome; it must not be hidden or converted into promotion. Mac launchctl itself still requires target-Mac verification.

The first full worker test used seeds 911920, 912021 and 912122. Changing reshape sensitivity .08→.055 produced aggregate bond-time 111,089→111,331 (+0.22%), but gate completions fell 150→128. It was **rejected**; the champion stayed unchanged. All three opening-world digests matched within their pair. This verifies a real comparison and refusal to promote, not an ecological improvement claim. `npm run test:lab:restart` additionally checks that a real HTTP cycle queues evaluation, an in-flight worker can be shut down, and the pending job survives server restart.
