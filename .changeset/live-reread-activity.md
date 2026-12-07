---
"@shivaedev/contract": minor
---

### Added

- A live subscription's `status` exposes `rereading`, which is set while a retry or resume reads a failure the query shows again.

### Fixed

- `isClientIdle` no longer reports the client idle while a live retry or resume reads a shown failure again: the query shows that failure with native `waiting: true` until the read answers, and a read the service refuses again settles it. A watched query also sets its value before its activity changes, so a client reported idle already shows the answer.
