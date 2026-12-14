# Genesis: always-on Mac evolutionary laboratory

Branch: `codex/mac-validated-evolution`. Node **24 LTS**; no Python, AI subscription, API keys or npm dependencies required. This is an experimental evolutionary system, not demonstrated general intelligence. This version adds [matched background evaluation](MATCHED_EVOLUTION_VALIDATION.md).

## Deploy on your Mac mini

Install Git and Node 24 (for example `brew install git node@24`, then put that Node on PATH). Check `node --version` prints `v24…`.

```sh
git clone --branch codex/mac-validated-evolution https://github.com/lucpattyn/projectgenesis.git
cd projectgenesis
npm run test:lab
npm run start:lab
```

Open http://localhost:3000 . No browser is needed for the simulation to advance. Closing a browser does not stop it; closing this foreground terminal does. Ctrl-C saves a final checkpoint. Do not run two servers against the same checkpoint directory.

## Keep running and restart after crashes/login

Stop the foreground server with Ctrl-C first. From this checkout:

```sh
node scripts/install-mac-lab.mjs
```

This installs a user LaunchAgent `org.projectgenesis.lab`, using the exact Node executable and checkout path. It restarts after crashes with a 60-second throttle and starts after **user login**, not before login. Keep the checkout at that location; reinstall after moving it or changing Node paths. No sudo required. The app binds only to 127.0.0.1, not the public network. Other machines require a separately secured proxy/tunnel; do not expose the unauthenticated control API.

In macOS Settings → Energy, prevent automatic sleep when the display is off. Display sleep is fine. A sleeping/powered-off Mac cannot experiment. This is not a hard CPU quota: scheduling is slowed to ten opportunities/second at speed one, process priority is lowered, and the Node heap is capped at 1 GB. Actual total memory can exceed the heap cap. Close the canvas when not watching to avoid rendering work.

Service commands:

```sh
launchctl print gui/$(id -u)/org.projectgenesis.lab
launchctl kill SIGTERM gui/$(id -u)/org.projectgenesis.lab
# Stop and unload (does not delete saved experiments):
launchctl bootout gui/$(id -u)/org.projectgenesis.lab
# Resume an unloaded service:
launchctl bootstrap gui/$(id -u) "$HOME/Library/LaunchAgents/org.projectgenesis.lab.plist"
```

To disable future login startup, unload it and remove only `$HOME/Library/LaunchAgents/org.projectgenesis.lab.plist` in Finder. Killing the service without unloading lets launchd restart it. Lab startup deliberately resumes a paused checkpoint.

## What it does

Every 1,000 ticks it records a result, retains surviving connected structures using the existing carry mechanism, changes seed, and starts another environment with fresh organisms alongside survivors. Existing ages, energy limitations, pantry stores, ordinary genome mutation and descendant resource-saving traits remain relevant; no immortal bonds or free reserve bonus is added.

The lab changes **behaviour**, not executable code: local reshape sensitivity and the requested neighbour energy-sharing rate. Only a matched-test-promoted champion becomes the parent of later recipe mutations; one quarter of mutations explore a wider bounded coefficient range. The live-world top-three archive is retained for observation, not allowed to bypass validation. Individual saving policies also mutate and inherit through the existing evolved resource policy. Environment seeds vary but growth budget, food attempts and stride multiplier remain fixed, preventing recipe search from simply choosing a larger energy subsidy. Environmental replenishment/reset founder energy remain explicitly external inputs.

The existing live selection score remains visible but no longer decides recipe promotion in validated mode. Parent and candidate are evaluated for 1,000 ticks in three matched fresh-world seeds, with a possible three-seed retry. Promotion requires bond-time improvement and starvation, cost and useful-work guardrails. These are heuristic tests, not a proof of optimal intelligence or efficiency. Only recipe coefficients are validated; individual saving traits still undergo ordinary ecological selection.

Strict accounting makes same-tick receipts pay outstanding operating costs first and funds facet capital from body surplus. Unpaid costs at death are visible, not silently reported as paid. This repairs two paths; it is not a proof of closed-system thermodynamic conservation for the whole simulator. Prices, food yields and lifespan are not discounted by this deployment.

## Saved data and recovery

`data/mac-lab/validated-world.checkpoint.json` plus `.previous` preserve world, cycle controller, search RNG, champion, pending evaluations, organisms and private traits. Checkpoints are atomic every 100 ticks, after completed evaluations and on orderly shutdown. Interrupted evaluations restart their bounded job rather than pretending it finished. Abrupt power loss may lose progress since the last successful save. `cycles.jsonl` records completed cycles; `evaluations.jsonl` records paired measurements/decisions. Each rotates at approximately 5 MB with one previous file. `service-error.log` reports errors and rotates at startup above 1 MB. Journals are audit summaries, not deterministic full replays or an unlimited research archive. Back up this directory while the service is stopped.

Upgrading from `codex/mac-evolution-lab`: unload the service first and back up `data/mac-lab`. The new preset deliberately uses a **new checkpoint filename** because simulation/evaluator code changed. It starts a fresh validated run and leaves `world.checkpoint.json` untouched; old worlds require the old source, not a forced migration. Switch to the new branch, run the tests and reinstall the LaunchAgent. No old checkpoint is silently relabelled as validated.

The UI's configuration hint identifies strict accounting; cycle recipes/mutations are in `/api/state` → `reincarnation` and completed results in the journal. `energeticEconomics.accounting` exposes paid/unpaid actor expenses and reconciliation error. A zero reconciliation error checks that ledger identity only.

Checkpoints require the same simulation source fingerprint and Node major version. **Before `git pull`, unload the service and back up `data/mac-lab`.** Code updates can intentionally reject old checkpoints. Do not delete a failed checkpoint to hide an error: preserve it, use the matching old checkout, or explicitly archive that run and start a new experiment. Config changes in the env file do not override restored checkpoint physics. Use a new checkpoint path for a deliberately fresh configuration.

Settings live in `config/mac-lab.env`. Start another isolated trial by overriding `GENESIS_CHECKPOINT_PATH` and `PORT`; do not reuse the original state. Existing `start:demo` remains the legacy control. No remote machine is configured by this repository itself.
