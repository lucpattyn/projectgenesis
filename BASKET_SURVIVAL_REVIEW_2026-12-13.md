# Energy baskets: implementation and survival check

13 December 2026 · `codex/genesis-consolidation` · local, uncommitted experiment; not pushed/deployed.

Later update the same day: the basket/prototype code was preserved in local snapshot `780f0ed`. Subsequent paid-renewal work and the separate port-3001 experiment are documented in `RESERVE_ACCESS_AND_RENEWAL_2026-12-13.md`; that newer handoff supersedes this report's live-run status. The basket results below remain unchanged.

## What already worked

The screenshot suggested unused resources, but visible organisms/food do not prove energy can reach a needy member in time. The running stable simulation already has capped food pantries, visible food-colored `+` markers, local reuse for declining members and a final pantry check for unpaid bond maintenance. It also has contact harvesting for immediate needs, without recruitment.

At the inspected live tick 692, six stocked chambers held 43.85 energy units. Pantries had delivered 487.56 to bodies and 261.62 to bond funding; 17.51 pantry units had been lost on death. These are cumulative delivered quantities, not numbers of rescued organisms. Therefore storage was not missing or entirely broken. Some energy is inaccessible, some is lost, and ageing still matters.

## New optional basket mechanisms

Two strategies were implemented and tested separately, without altering the stable demo preset:

1. **Proactive contact reserves:** save surplus from adjacent unbonded living organisms in existing pantries, above their reproduction threshold, paying capture costs/losses. This increased hunger deaths in all screening seeds. It remains disabled; do not recommend it as a survival fix. `GENESIS_CONTACT_RESERVES=1` is a research control only.
2. **Waste baskets:** collect actual meal overflow or nearby death leftovers into existing pantries. This never additionally debits a living organism's body energy. It catches energy already destined for overflow/death handling, not arbitrary energy anywhere on the screen. `GENESIS_WASTE_BASKETS=1` selects this optional experiment.

Waste collection requires a living owner with a real path to an existing closed pantry loop and a physical one-cell encounter. It shares a per-component four-unit withdrawal budget per tick across waste sources, respects owner capacity (including in-flight cargo), pays the existing 0.1 capture cost and 20% conversion loss, and protects the collector's bond-funding floor. Merging components cannot reset prior same-tick spending. There is no new energy source, global resource sweep, forced recruitment or immortal bond.

Recovered food keeps its color; recovered body energy is represented as BLUE long-keeping reserve. Existing rules eat GREEN/BLUE for member needs and can use stores for real unpaid upkeep. Collection creates no special bond-strength bonus. The existing `+` marker shows actual stocked loops; the small footer's `rescued … to baskets` quantity is cumulative this cycle, while `pantry` is current stock. Captured energy may later spoil or be lost; a rescue counter is not a survival count.

Overflow removed from a source cannot also become a plume or capacity loss. Recovered corpse energy is deducted before residue/death-loss calculations. Already-owned dead pantry stock is transferred with loss, not deposited into the accounting ledger a second time. Dead in-flight message cargo retains its existing explicit death handling, rather than being duplicated as salvage. Carry-over preserves stored stock through existing owner-based rules; counters/budgets reset each world. Strict source fingerprints require a new checkpoint path for this code.

## Matched headless results — storage is functional, survival is not solved

Each screen used three prior development seeds × on/off × 1,200 ticks, including a 1,000-tick world transition. Twelve jobs, 14,400 ticks total, no failed jobs. Both output directories were re-opened and validated/skipped without re-execution. Held-out seeds and longer soaks were not run. No hyperparameter search or positive seed selection was performed.

| Seed | Stable final bonds | Contact-reserve bonds | Waste-basket bonds | Stable / contact / waste hunger deaths | Contact / waste energy banked |
|---|---:|---:|---:|---|---:|
|160104|78|60|64|9 / 17 / 13|87.35 / 42.24|
|160121|67|54|53|10 / 14 / 13|96.99 / 30.01|
|160138|49|36|43|5 / 9 / 9|20.09 / 24.94|

| Seed | Stable bond-ticks | Contact reserves | Waste baskets | Stable / waste pantry feeding |
|---|---:|---:|---:|---:|
|160104|64,342|58,731|58,057|89.47 / 152.23|
|160121|44,577|47,720|45,581|78.97 / 83.23|
|160138|29,717|26,542|28,632|64.14 / 65.64|

Waste-basket capture cost was 2.4/2.0/1.2 energy units respectively; conversion losses are separately charged. It recovered usable stock and increased pantry feeding in all seeds, but final bonds fell and hunger deaths rose in all three. Mean paired bond-time difference was -2,122 with descriptive bootstrap interval [-6,285, +1,004] at n=3. This is not evidence of improved persistence. Raw death counts are not exposure-normalized mortality rates; do not turn either bigger populations or lower age-death counts into a survival claim.

The baseline had 44/34/25 age deaths versus 9/10/5 hunger deaths. More storage cannot by itself replace ageing members or repair lost physical access. Even when current stock is high, it can be owned by well-fed or disconnected members while another part of the population needs it.

**Decision:** retain both switches off in `start:demo`; leave the currently running stable world unchanged. Waste baskets are available for an explicit visual experiment, not promoted as a proven survival improvement. The next useful diagnosis is the distribution/renewal bottleneck: identify whether needy members can physically access saved inventory before death or edge failure, and why replacement timing fails. Do not compensate by indiscriminately draining more healthy organisms or inventing energy.

## Try the optional visual mode

Stop the existing server first, then:

```powershell
npm run start:baskets
```

This uses `config/demo-waste-baskets.env`: waste capture on, proactive living-surplus banking off, all other stable-demo settings retained. It starts a fresh world. Watch existing food-colored `+` markers and the compact `rescued … to baskets`, pantry, fed and bond-fuel counters. To compare, restart with `npm run start:demo`. No live reset was performed during this implementation.

## Verification and evidence

Passed: `test:contact-reserves`, `test:waste-baskets`, `test:batch`, `test:consolidation`, and `test:release` (including the new optional preset startup).

Tests verify capacity/locality, positive capture expense, source/body protection, shared caps, actual later member feeding and upkeep, no recruitment, no duplicate plumes/death residue, dead-pantry loss handling, checkpointed baskets/budgets, read-only snapshots and off controls. Existing release tests cover speed parity, occupancy, pantry ownership/routing and markers. Maximum pantry-ledger residual in the waste screen was below `9e-12`.

Raw results/manifests/configurations/costs/hashes:

- `research-results/contact-reserves-screen-2026-12-13`, source fingerprint `f8297a3658edc4738f76fc7225d00ed02f00b7df44a1af5b09645603683047d4`.
- `research-results/waste-baskets-screen-2026-12-13`, source fingerprint `3d2051dcd172a43f69cf0b2df01d50f170fc209e4d198a0ecf117aff933f7082`.

Node v24.14.1. These were sequential development revisions of an uncommitted worktree based on `d6fe11f`, not one frozen-source combined study. Do not overwrite/resume the first directory with the second source fingerprint. Its same-capture code remains available behind the disabled research switch, but later observer fields/source identity differ. Both screens' control physical bond-time/final-bond/hunger counts match. CPU/wall timings are recorded, not measured electricity. Unrelated pre-existing README/planning and research/handoff changes were preserved.
