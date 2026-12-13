# Independent provisioning confirmation — complete, rejected

6/6 completed, no failures/missing. Previously untouched seeds 431451/431477/431499, 2,000 ticks, baseline versus only `reproductionFoodUnitsPerOrganism=3`. Clean frozen `a7ff0e4`, source hash `224eaa7ed44f81daeece8d3a019c81ff61e810aeb0eb2242c932c6266c2672a4`, Node v24.14.1. All digests audited. No retuning or winner replacement.

Baseline→3.0 hunger deaths/1,000 organism-ticks:
- 431451: 1.16016→1.25824; raw deaths 220→258; bond-time 158,261→159,426; final population 234→203.
- 431477: .26740→.26740; raw deaths 17→17; bond-time 70,103→70,103; population 28→28.
- 431499: .53273→.53273; raw deaths 44→44; bond-time 86,044→86,044; population 21→21.

Zero hunger wins (two ties, one loss). Pooled burden ratio 1.085393; bond-time ratio 1.003705; final population ratio .890459. Fails primary and paired-win guards, despite no severe >25% seed regression. No promotion and no more biological tuning in this pass. Identical reported metrics on two seeds are not asserted to prove every full trajectory identical.

The earlier developmental improvement and calorie-mix rationale are not independent survival confirmation. Keep this failed confirmation visible. The optional `start:energy` preset is explicitly a failed research comparison, not a recommended survival/deployment preset; it is not started automatically. Existing stable/live worlds remain unchanged.
