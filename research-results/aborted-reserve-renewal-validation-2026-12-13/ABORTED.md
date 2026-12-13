# Aborted validation — no performance conclusion

This batch used source `64edb0d` and seeds 782113/982451. It was stopped after the screening revealed that failed nursery attempts rerolled the main ecological RNG. Two job records completed; four jobs did not complete. Cancellation interrupted the invocation journal, so there is no completed-batch summary. No failed ecological result is silently replaced.

The outcomes were not inspected to choose a new policy. The entire validation attempt is retired rather than presented as confirmatory evidence. Fresh seeds 884321/993721 were verified unused and declared for the frozen RNG-corrected validation. Source `4092f63` fixes the failed-attempt non-intervention issue. The stale runtime lock is deliberately not archived as part of this evidence directory.
