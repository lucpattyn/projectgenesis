# Consolidation handoff — Stages 3, 4 and 5

9 November 2026 · local branch `codex/genesis-consolidation` · not pushed/deployed.

## Bottom line

The experimental mechanisms and evaluation tools are implemented and tested. **The ecological promotion gates are not met.** Keep the published demo settings: legacy/reference pantry routing, no new messaging reinforcement, and inherited resource policy off. No mechanism was deleted and no live world was reset.

Thirty-six ecological jobs completed without failures, totaling 62,400 ticks. Every study was re-opened with one worker: all 12 existing records were validated/skipped, with zero re-executions. The three reference runs independently repeated in the messaging and ablation studies have identical complete deterministic outcome digests despite different worker counts. Screening is not held-out validation. No 30-seed or 10,000-tick soak was performed.

## 3. Local communication: content works; this protocol is not a survival improvement

The paid chain fixture demonstrates truthful information causing useful reverse-path delivery; real and shuffled envelope/cost parity holds there. In the changing ecology, truthful content delivered more useful tagged food than shuffled on every seed, but the primary outcome failed: real messaging caused **2, 13 and 36 additional hunger deaths** versus local-only. Dynamic traffic/cost is not matched once the worlds diverge. More food delivered is not newly generated energy and does not establish a net survival benefit.

Decision: no default promotion or reinforcement reward. See `LOCAL_MESSAGING_2026-11-09.md` for exact per-seed food, death and cost results. A future protocol study should reduce redundant paid advertisements with explicit controls for information conveyed by silence/sender identity—not add more subsidy to hide overhead.

## 4. Contact harvesting × loop circulation

Each arm ran 2,000 ticks on the same three development seeds. Messaging remains reference; saving policy remains the fixed prior rule. `both` means contact harvesting and fast-loop circulation/closure enabled; other ecology and costs remain recorded rather than retuned per arm.

| Seed | Both: bond-ticks | No contact | No circulation | Neither | Interaction |
|---|---:|---:|---:|---:|---:|
|160104|220,982|121,594|83,114|89,587|+105,861|
|160121|86,630|76,093|106,636|98,905|+2,806|
|160138|62,656|61,530|65,109|61,149|-2,834|

Interaction is `both - no-contact - no-circulation + neither`. Mean interaction: +35,277.67 bond-ticks; descriptive paired bootstrap interval [-2,834, +105,861], **not a stable general interaction estimate at n=3**.

Contact harvesting increases bond-time with circulation in all three seeds, but not consistently without it. Circulation with contact adds +137,868/-20,006/-2,453 bond-ticks: clearly seed-dependent. Bond-time per simulated operating-energy unit for both versus neither is 1.677/1.715, 1.470/1.628, 1.193/1.375. The largest structures are not necessarily the most cost-efficient. This ratio is not global thermodynamic efficiency or hardware power consumption. Hunger deaths, founder-outliving lineages, longest lineages, age/total deaths and costs are retained in raw records; they must not be replaced by the bond-time score alone.

Decision: no uniformly non-regressing lean preset is demonstrated, so retain switches/code and the current default. The simplification acceptance gate remains open; this is a targeted factorial screen, not an exhaustive whole-engine ablation.

Reproduce the hash-checked matched analysis:

```powershell
node scripts/analyze-factorial.mjs research-results/ablation-screen-2026-11-09
```

## 5. A real heritable decision, not proven adaptation

One bounded quantitative locus controls surplus saving (0–30%, mutation probability 10%, step at most 3 percentage points). It uses existing paid storage/capacity/protected-budget rules. It is explicitly separate from the prime genome. Existing ordinary reproduction and authored cycle-elite selection transmit it; no extra offspring, free food, reward or policy-specific energy budget was introduced.

Four arms ran 1,200 ticks, crossing one environmental reset, on **new screening seeds**. Evolved, resampled and inherit-only start with identical founder variation. Resampled offspring redraw their trait; inherit-only offspring have no mutation; fixed offspring retain 15%.

| Seed | Fixed bond-ticks | Evolved | Resampled | Inherit-only | Fixed / evolved hunger deaths |
|---|---:|---:|---:|---:|---|
|410009|44,483|35,911|40,111|34,513|6 / 7|
|411022|58,752|51,871|45,014|51,871|7 / 6|
|412035|54,699|49,682|154,490|49,682|2 / 14|

Evolved minus fixed: -8,572/-6,881/-5,017 bond-ticks (mean -6,823.33; descriptive bootstrap interval [-8,572, -5,017]). There were 20 effective mutations across evolved runs, with 191 ordinary and 36 cycle-offspring inheritance events. Mutation and inheritance occurred, but **did not outperform fixed saving**. Evolved and inherit-only have identical aggregate bond-time in two seeds despite different trait summaries, so trait changes alone cannot be called useful learning.

The resampled third seed's large bond-time came with 173 hunger deaths versus fixed's 2, 361 births versus 47, and no founder-outliving lineage versus fixed's 3. It illustrates why selecting the biggest visible structure or highest raw bond-time can favor unstable population turnover. Evolved and fixed mean founder-outliving counts were equal across the screen. No generalization advantage is established.

Decision: leave `GENESIS_RESOURCE_POLICY` absent/`off`. Keep all controls available. Distribution summaries (mean/min/max), mutation/inheritance counters, initial/final configs and deterministic state digests are recorded; this pilot does not measure causal trait-level fitness or prove a selected optimum. Before further policy expansion, choose a persistence-and-cost objective that rejects boom/bust growth, allow a longer selection horizon, and reserve untouched environments for an explicitly declared validation—not for tuning.

## Provenance, costs and raw evidence

| Study | Immutable simulation code | Source fingerprint | Raw directory |
|---|---|---|---|
|Messaging|`1aafdfb0fa532a2c9b6fd3495e88c26d4204461c`|`badfe581a3099955a29fc49cdc0a21ff226a9520a2e21022d4a16b8d95753bf6`|`research-results/messaging-screen-2026-11-09`|
|Ablation|same Stage-3 code|same fingerprint|`research-results/ablation-screen-2026-11-09`|
|Saving policy|`23cba42af144f255735c36d9f4f318e4be25200e`|`74d5adab18b68eb3590e8cf566d396d07c4416dc0038771f44b0fc2499146620`|`research-results/resource-policy-screen-2026-11-09`|

Node v24.14.1. Messaging/ablation ran in a clean isolated local clone pinned to Stage-3 physics; the ablation manifest was declared separately and is committed with Stage 4/5 source. Policies ran on Stage-5 source. Metadata includes exact manifests, source hashes, launch commit, actual configurations, invocation history, hashes and per-job costs. Do not combine these source versions as if they were one experiment. Unrelated pre-existing research JSON/handoff remain untouched in the working tree.

Summed worker thread CPU: messaging 1,223,969 ms; ablation 769,968 ms; policies 582,625 ms. Summed worker wall times: 2,087,890 / 1,239,835 / 831,129 ms; these are **not elapsed batch duration** and include contention. Policy-run costs include the entire evolutionary trajectory; no separate offline training was done. No watts/energy-efficiency claim. Maximum absolute tested pantry/circulation/cargo residual across these runs was below `1.2e-10`.

Verification passed:

```powershell
npm run test:messaging
npm run test:factorial
npm run test:resource-policy
npm run test:batch
npm run test:consolidation
npm run test:release
```

Policy tests include real paid phenotype, bounded mutation, independent RNG, active-policy checkpoint/uninterrupted trajectory equality, carry and fixed/off parity. Existing release tests cover pantry ownership, upkeep, simultaneous circulation, renderer markers/heatmaps, speed/occupancy parity and both demo startups. New strict source fingerprints reject old checkpoints; preserve old files and use a new checkpoint path for this source. The published tag/branch remain untouched remotely. No push or deployment was requested by this stage work.
