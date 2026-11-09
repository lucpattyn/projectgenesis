# Stage 1: deterministic checkpoints and smaller viewer payloads

9 November 2026. Development branch: `codex/genesis-consolidation`.
Reference: release `f512536fbefd066ab0e2739855e916ee322c0958` (`genesis-demo-2026-10-24`). No ecological mechanism, input budget, mutation rule or survival parameter is changed. The published tag and existing live process are not replaced by this work.

## Start and resume

Use Node 24 (tested with 24.14.1), repository-root working directory, **one process and one writer per checkpoint path**:

```bash
npm run test:consolidation
npm run test:release
npm run start:persistent
```

`config/demo-persistent.env` uses the stable/control ecology, with:

```dotenv
GENESIS_CHECKPOINT_PATH=data/demo-world.checkpoint.json
GENESIS_CHECKPOINT_INTERVAL_TICKS=250
```

The process creates an initial checkpoint, saves periodically at complete tick boundaries after reincarnation processing, and saves on handled SIGINT/SIGTERM shutdown. Restarting with the same path resumes saved state. Clear conflicting inherited environment variables before using Node env files; process environment values take precedence.

Saved world settings, seed, speed and paused state take precedence over startup ecological presets. To intentionally start fresh, stop the service and select a **new checkpoint path**, preserving the old files. Do not assume changing `GENESIS_SEED` overrides a saved world. Do not run stable and experimental services against the same path. Generic startup and the two old demo env files do not opt into checkpointing.

## What is preserved

Actual organism/world/controller state, genome-generated brains and execution state, energy and food ownership, bonds and reserves, custom image field, environmental layers and their aliases, finite patch stocks, independent random streams, cycle history and controller search state. Existing retained diagnostics are included, not an unlimited replay log. Caches referring to member objects preserve graph identity. Runtime timers, code/engine functions, HTTP sessions and wall-clock FPS measurements are not physical saved state.

The seeded generator gains get/set-state methods without changing its original numeric sequence. Independent patch RNG state must be retained separately; resetting it to the main RNG would change future relocation.

Checkpoints are not `/api/state` snapshots. V8 serialization preserves Maps, Sets, BigInts, non-finite values, undefined values and reference aliases. Class methods and RNG functions are rehydrated explicitly. Unsupported object/function types fail rather than silently disappearing.

## Durability, compatibility and failures

- Schema/version, Node major and normalized simulation/server/checkpoint source fingerprint are checked. A different simulation implementation is rejected until an explicit migration is written. A frontend-only change does not change the physics fingerprint. Cross-version/architecture migrations are not established.
- Payload SHA-256 detects accidental corruption. It is **not authentication**: load only operator-owned checkpoint files, never user uploads. Files are capped at 128 MB.
- Write a unique temporary file, sync it, then atomically rename it into place. Retain a validated previous checkpoint as `.previous`; an already-corrupt primary must not overwrite the good recovery copy. Physical filesystem/power-loss durability depends on the host; directory syncing is not claimed.
- A corrupt/incompatible primary tries the previous copy. If both are unusable, startup fails; it does not silently start a new population. If both files are absent, a new configured world starts. Inspect `persistence.resumedFrom` to distinguish recovery from ordinary resume.
- Save requests are serialized and coalesced to at most one waiting immutable snapshot. Failed writes surface in logs and `persistence.lastError`; the running world may continue, so monitor that status. A failed final save exits nonzero. Protect and back up checkpoint files outside Git.
- An abrupt kill/crash normally loses work since the latest completed save; the previous recovery copy can be older by another interval. Windows force termination and some service shutdowns bypass signal handlers. A blocked/failed disk can lose more; a 250-tick interval is not a guarantee under I/O failure.
- No distributed lock, durable event replay, deployment migration or automatic cross-host failover is included. Use one process/replica; multiple independent worlds still cause inconsistent viewer ticks.

## Viewer protocol

`GET /api/state` retains the full research response. `GET /api/state?view=viewer&selected=<id>` keeps the entire visual world, bonds, facets, pantries and markers, but sends only one inspected organism's full brain/ledger. Other organisms retain their visual fields. Missing/dead selections fall back to the first living organism; empty populations remain valid.

Viewer time series are capped at 60 recent entries and diagnostic lists at 12. This is explicitly marked by `projection` metadata; full histories remain in the research endpoint and checkpoints, within their existing retention limits. Clicking an organism requests fresh detail; loading guards handle an in-flight selection change. Public assets and proxy caches must not serve stale JavaScript.

State responses negotiate asynchronous gzip with `Accept-Encoding`, honor an explicit `gzip;q=0`, and include `Vary: Accept-Encoding`. The browser uses the compact query automatically. Existing single-flight polling, session/version checks and renderer colors are retained. No WebSocket/SSE/delta protocol is added yet.

This first implementation projects from the full snapshot: it reduces transmission, client parsing and repeated brain/history data, **not all server-side snapshot generation work**. Gzip also consumes CPU. Further caching/delta work must be measured rather than assumed to improve performance.

Measured fixture: seed 160104, stable pantry/circulation ecology, tick 250, 42 organisms:

| Representation | Bytes |
|---|---:|
| Full JSON | 780,629 |
| Viewer JSON | 376,892 |
| Full JSON + gzip | 65,389 |
| Viewer JSON + gzip | 41,396 |

The viewer removes about 52% of raw bytes. Viewer+gzip is about 95% smaller than uncompressed full JSON, or about 37% smaller than compressed full JSON, in this one fixture. These are network sizes, not measured CPU/electrical savings, broad population benchmarks or mobile load certification.

## Verification

- `test/checkpoints.mjs`: original RNG sequence, exact resumed/uninterrupted state across multiple cycle boundaries, an actual qualifying grown structure carried after 250 growth ticks, custom fields, inventories, Maps/Sets/aliases, independent patch relocation RNG, incompatible/corrupt files, previous-copy recovery and latest-write coalescing. The grown fixture deliberately shortens its cycle boundary to exercise carry promptly; it is a durability fixture, not a survival experiment.
- `test/persistent-server.mjs`: real child-process periodic writes, handled graceful shutdown and restart, saved-preset precedence, selected viewer fidelity, gzip/refusal negotiation and fail-closed corrupt startup. Signal dispatch is simulated through a private test IPC channel for Windows portability; it is not a public API endpoint.
- `test/viewer-state.mjs`: retained visual fields, one complete inspected brain, bounded histories, no mutation/RNG effects and measured payload sizes.
- Existing release tests remain necessary, including speed/headless parity and renderer/accounting controls. No useful-communication or new survival result is claimed by this stage.

Next gate: a bounded, deterministic multi-seed evaluation runner. Messaging remains planned, not implemented.
