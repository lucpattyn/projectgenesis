# Tomorrow's handoff: useful local messaging between bonded organisms

Prepared 24 October 2026. Historical plan; implemented locally on 9 November. See `LOCAL_MESSAGING_2026-11-09.md` for protocol differences, tests and current evidence. No general ecological benefit is established.

Update 9 November: this is stage 3 of `CONSOLIDATION_PLAN_2026-11-09.md`, on `codex/genesis-consolidation`. Infrastructure and runner gates passed. The separate-branch suggestion below is superseded. Fixed-cadence zero-inclusive advertisements replace hunger-only sends to prevent sender identity from defeating the shuffled-content control. No reinforcement is added pending ecological evidence.

## 1. Resume from this exact release

- Repository: https://github.com/lucpattyn/projectgenesis
- Branch: `codex/adaptive-morphology-world`
- Verified release: `genesis-demo-2026-10-24`
- Full commit: `f512536fbefd066ab0e2739855e916ee322c0958`
- Recommended demo/control: `npm run start:demo`.
- Optional reproduction forecast: `npm run start:demo:experimental`.
- Environment files: `config/demo-stable.env`, `config/demo-experimental.env`. They differ only in `GENESIS_REPRODUCTION_RUNWAY` (0 versus 1).
- Deployment instructions: `GENESIS_DEPLOYMENT_FOR_DEVELOPER.md` and `DEPLOYMENT_HANDOFF_ADAPTIVE_WORLD.md`.

The latest demo has reliable food saving/reuse, visible food-colored `+` markers, contact energy harvesting, paid small-loop circulation, closure preferences and reincarnation carry-over. Outcomes remain seed-dependent. The optional reproduction forecast improved one weak seed but did not solve overshoot; do not quietly enable it in the primary messaging comparison.

Tomorrow, inspect status and repository instructions first. Preserve unrelated work, including the generated `research-results/guided-image-memory-task.json` modification and untracked `REINCARNATION_DEPLOYMENT_HANDOFF.md` if still present. Do not reset the checkout or overwrite either. Create a separate experimental branch, e.g. `codex/local-messaging-experiment`, from the verified release while preserving local work. Do not change the release tag or push a new experiment until verification and explicit publication authorization.

Today's request is only to record this plan. Leave the running world and its configuration unchanged; no automation or tomorrow reminder is requested.

## 2. Objective and central hypothesis

Make this causal chain observable:

**Local need → paid message → another member changes a decision → real cargo delivery → measurable benefit.**

Hypothesis: a member can use information about a need it cannot directly sense to deliver existing food more effectively, after communication and transport costs. Successful communication should be more useful than equally costly irrelevant communication.

Do not equate food motion, pretty topology, extra signaling or longer survival alone with meaningful information. Do not claim neural-network superiority, learning, image recognition or electrical-energy efficiency from this experiment.

## 3. What is missing now

`server/simulation/food-pantries.js` currently calculates demand through `pantryDemandDistances`: it inspects member energy and edge deficits, then propagates a shortest-distance gradient across the physical graph. This is useful pantry routing, but it is centralized simulation bookkeeping, not members learning about remote need from exchanged messages.

Existing courier/gate knowledge, collective pulses, topology traces and loop circulation are separate mechanisms. Audit and reuse compatible infrastructure where appropriate, but do not mistake an existing global query or structural diagnostic for newly communicated knowledge.

The new experiment should replace the **remote hunger-routing decision** with bounded node-local information. Keep the published behavior available as an unchanged off/reference mode. Other unchanged supports must be listed as background mechanisms; this experiment does not establish that the whole ecology is decentralized.

## 4. First implementation: bonded hunger requests only

### Local observation

A member observes only its own energy trend, recent operating costs, owned pantry, and immediately attached obligations. Use the existing operating-target/endowment concepts instead of adding a large set of hunger thresholds. Request edible energy before starvation, not after death. A member at zero energy cannot transmit a free rescue request.

Start with one commodity: edible GREEN/BLUE pantry energy. RED remains bond fuel under existing rules; do not silently treat it as edible. Leave explicit requests for bond maintenance, gate reports and image observations for later.

### Request packet and bounded state

Use a small fixed schema: request ID, origin ID, origin incarnation/world epoch, sequence, creation tick, remaining lifetime/hops, bounded amount and commodity. Urgency may be derived from the sender's own deficit; it is a report, not an authoritative world query.

Each node keeps bounded inbox/outbox, seen-ID entries, outstanding request amount and temporary reverse-route entries. Use explicit eviction/expiry. No world-wide demand table is available to an organism. Seed iteration and arbitration reproducibly; do not introduce untracked randomness.

Keep the initial configuration small: enable/mode, per-hop communication cost, hop/lifetime budget, per-node forwarding budget and request cooldown. Reuse existing cargo bandwidth, capacity, loss and donation floors. Hard queue limits are safety bounds, not evolvable behavior.

### Transport of messages

- Messages traverse actual, live, adjacent, non-dormant bonds; never through distance alone.
- Use synchronous inbox/outbox buffers: one message hop per tick, regardless of organism iteration order. Newly received messages cannot cross another edge in that tick.
- The transmitting node pays a real energy cost once per attempted transmission under the declared delivery policy. Protect its immediate survival; if it cannot afford a send, it waits or drops the packet. Record the cost as an expense, not food or useful-work income.
- Suppress duplicate IDs, immediate backtracking and replay. Bound flooding, outgoing degree work and total per-node transmissions. Expired packets cannot be revived by relaying.
- On first accepted request, remember the incoming neighbor as the temporary next hop toward the requester. This is local routing state, not an end-to-end path supplied by a global search. Validate that neighbor again when using it.

### Donor decision and response

A donor checks its own inventory, operating needs, commitments and valid request entries. It may ignore an unaffordable or stale request; forwarding does not compel donation. Use bounded urgency/age arbitration with deterministic fairness, not a permanently privileged member.

For the first pass, food returning on the request's reverse entries is the response; a separate OFFER/ACCEPT exchange is optional future work, not necessary to prove the first mechanism. Put the request ID and destination on a bounded cargo record so forwarding nodes can follow their own reverse entry.

Multiple donors must not create duplicate inventory or unrestricted commitments. Track request-associated cargo and bounded outstanding quantities locally; cap acceptance at actual need and capacity. If parallel responses oversupply a request, retain the excess as real owner-held stock or apply a declared disposal loss—never count it as another successful fulfillment. Do not invent perfect global reservations to eliminate concurrency.

### Physical food delivery

Reuse owned GREEN/BLUE food, actual per-sender bandwidth, receiving capacity and existing crossing losses. A food quantity is owned in exactly one place: do not count it both as a pantry item and as separate cargo. Signal travel and cargo travel are distinct, each at most one hop per tick. Shared outgoing traffic must obey the total existing bandwidth, not receive a new budget per packet.

Intermediate nodes may consume emergency food only under an explicit policy that debits the cargo and reduces the remaining delivery. Otherwise keep transit allocations protected from accidental ordinary pantry rerouting. Check route validity each hop; on expiry, broken bond or recipient death, release the remaining food to its current owner's pantry or record an explicit loss. Do not teleport it back to the donor.

## 5. Reinforcement and credit assignment

Stage 1 proves requests and food delivery **without adding reinforcement**. That prevents better outcomes being caused by a second intervention.

Stage 2 may reinforce only the surviving bonds that carried verified useful deliveries. Use bounded route receipts/crumbs and existing paid useful-work mechanisms; do not run a global path search after delivery to invent a successful route. Feedback acknowledgments also take hops and cost energy. Duplicated or circulating cargo must not receive repeated credit. Demand cannot be manufactured by a sender and then rewarded without an actual useful receipt.

No new energy subsidy, reward for a shape label, immortal bonds or reinforcement merely for broadcasting. Graph adaptation and inherited variation remain possible later; authored local messaging is not itself learned communication.

## 6. Tick order, lifecycle and conservation requirements

Implement a small separate module, tentatively `server/simulation/local-messaging.js`, with explicit delivery, emission/forwarding and cargo-routing phases. Inspect `Simulation.step()` before choosing their exact insertion points. Publish the ordering; do not give messages or cargo multiple hops through a same-tick loop.

Candidate ordering: deliver last tick's paid messages; observe local pre-action needs and select outgoing requests; let the pantry pass use only already available request state; perform the normal organism/energy/maintenance phases. Newly created messages and newly transferred cargo become eligible to forward next tick. Sender energy debits must be visible to existing survival checks. Verify this ordering experimentally rather than copying it blindly.

Audit interaction with `prepareFoodPantries`, `applyLoopCirculation`, final `settlePantryMaintenance`, reproduction and existing one-hop sharing. Do not pay the same bill twice, spend one inventory through two routing paths or revive a member after age/hazard death.

Cycle boundaries: preserve living organisms and their real food under the release's existing carry rules, but clear outstanding message IDs, routes, promises and cargo routing tags. Convert tagged stock back to ordinary owner-held stock exactly once. IDs are remapped across cycles, so stale request addresses must never point to unrelated newcomers. Do not inherit unverified requests into children. Durable memory of proven routes is a later, separately tested intervention.

Useful accounting identities:

- Opening food + actual deposits = closing food + member consumption + bond payments + spoilage + transport/death/disposal losses.
- Communication expense = sum of actual paid transmission charges.
- Actual delivered quantity cannot exceed unique dispatched food minus declared losses/diversions.

Messages do not create energy or remove the existing food/energy budget constraints.

## 7. Fair comparisons: content must matter

Keep the released preset as a fourth reference, and compare three treatments with identical ecology, seeds, initial inventories and budgets:

| Treatment | Remote demand decision |
|---|---|
| Published reference | Existing centralized demand gradient; no new messages |
| Local-only control | No remote demand gradient and no requests; retain identical declared local/storage behavior |
| Real messages | No remote demand gradient; genuine paid local requests drive cargo routing |
| Shuffled-content control | Same message mechanism and costs, but request need/urgency content is decoupled from actual remote need |

**Disable the centralized demand gradient in all three new treatments**, not just the real-message treatment. Do not leave it as a fallback that secretly delivers the answer. Existing storage-directed fallback and direct neighbor assistance, if retained, must be identical and explicitly reported.

Shuffling needs care: naive random destinations alter hop counts, traffic and physical reachability. Begin with controlled fixtures and a recorded communication-envelope replay, preserving send timing, sender/receiver, packet size and charged costs while permuting need/urgency content independently of actual need. The controller may do this for the null experiment; real organisms may not access that global information. Full ecological replay can diverge in survival and connectivity: report actual traffic/cost differences rather than calling it perfectly cost-matched. Consider a dummy-message traffic-matched control if needed.

Validate deliveries against actual recipient deficit, not the possibly shuffled request claims. The evaluator may inspect world truth to score outcomes; that truth must never be exposed to donor decisions. Fix the control protocol before choosing favorable seeds.

## 8. Safe sequence for tomorrow

1. Read this file, the release handoff and `REPRODUCTION_RUNWAY_2026-10-24.md`; inspect status and establish the off/reference baseline.
2. Add switchable bounded state, per-hop costs, synchronous message delivery, duplicate suppression and diagnostics. Test a fixed chain before ecology runs. No change in off mode, including RNG sequence.
3. Add one-hop reverse-request food transport with exact ownership/loss/capacity accounting. Test a branch, competing donors and recipient/route failure.
4. Integrate the explicit routing-mode switch so the new treatments cannot use `pantryDemandDistances`. Preserve the released reference mode untouched.
5. Run controlled fixtures and real/local-only/shuffled comparisons **without reinforcement**. Check that useful information, not extra energy or an oracle, explains any benefit.
6. Only if this works, add bounded paid success feedback and an ablation against the no-reinforcement treatment.
7. Run initial matched seeds 160104, 160121 and 160138 for at least 2,000 ticks, spanning a cycle boundary. Check short/long prefix parity and both headless/normal-speed parity. If selecting parameters on these, add fresh held-out seeds before claiming generality.
8. Add unobtrusive request/response flashes and a compact counter/tooltip; run the local demo only after accounting and lifecycle tests pass. Update results and deployment notes. Do not push or replace the deployed preset automatically.

Defer inter-component contact exchanges until bonded communication is demonstrated. Then test one-hop physical encounter exchange with bounded age/credibility and no automatic recruitment, remote cargo movement or fabricated routes. Defer image semantics, multi-commodity bargaining, gate consensus changes and evolved messaging policies.

## 9. Tests and reporting

Unit fixtures must cover: one-hop timing; no same-tick relay; unaffordable sends; expiry; duplicate/replay storms; queue bounds; broken/dormant edges; deaths; cycle remapping; competing requests/donors; stock ownership; full receivers; consumption/diversion; food loss; communication debits; fair rotation; deterministic/off-mode parity; and no use of global demand knowledge in the new mode.

Report per treatment and seed: actual unique food dispatched/delivered/usefully consumed; request delivery latency; fulfilled/expired/duplicate/dropped requests; bytes or fixed-size packets/hops; communication energy; cargo losses; starvation/age deaths; births; final population/bonds; integrated bond-time; motif lifetime; carry-over; and complete food-ledger residuals. Distinguish cumulative counters from current stock and offered quantities from delivered ones.

Success requires real messages to outperform local-only and appropriately matched irrelevant-message controls on a predeclared useful-delivery or survival-per-cost measure, without hidden energy, remote-state access or accounting errors. Count results with uncertainty across seeds; do not select only final bond counts or early attractive frames. Failure is informative and should preserve the release as the fallback.

For a later efficiency claim, measure CPU time, memory, updates, messages and end-to-end latency with rendering separated. Charge preprocessing/global scheduling overhead. Virtual energy is not joules. Electrical savings versus conventional routing, image algorithms or neural networks remain untested.

## 10. First instruction when resuming

“Continue from `NEXT_STEP_LOCAL_COMMUNICATION_2026-10-24.md`. Preserve release `genesis-demo-2026-10-24` and unrelated local work. Implement bounded paid bonded hunger messaging and real reverse-route pantry delivery as a separate switchable experiment. Remove global remote-demand routing only in the new treatments. Prove conservation, causality and lifecycle safety before reinforcement or between-component contact exchange. Report real, local-only, shuffled and published-reference results honestly.”
