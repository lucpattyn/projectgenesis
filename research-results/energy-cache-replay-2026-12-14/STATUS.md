# Technical cache replay — exact biology, no demonstrated speed gain; cache removed

One 2,000-tick replay of development seed 713317 with corrected partial harvesting. Frozen cache source `34ce5d1`, hash `7e3aa79db159ea20b708b2ba15c6cf72362153b25acfb897307a8c67d02c3607`, Node v24.14.1. Record digests audited. Complete outcome digest equals the uncached `12e0bf0` screening record exactly. This is not a new independent seed or another survival win.

Recorded thread CPU: uncached 647,094 ms, cached 686,422 ms. Wall: 783,190 ms versus 827,037 ms. Contention/JIT/GC were not controlled for an isolated performance benchmark, so this cannot establish intrinsic slowdown—but it does not demonstrate the hoped-for speedup. The cache was removed rather than retained as an unsupported optimization. Preserve its passing trajectory/death fixture and this negative performance result; do not advertise CPU or electrical-energy savings.
