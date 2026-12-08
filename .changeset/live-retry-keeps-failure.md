---
"@shivaedev/contract": patch
---

### Fixed

- A live query whose read fails with a transient outage keeps showing that failure, without `waiting`, while it retries on its backoff, so a screen built on `useQuery` no longer flips back to its loading state on every retry. The new `retrying` status flag and `isClientIdle` still count the retry as busy until it answers; a resume still shows the failure as waiting.
