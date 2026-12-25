---
"@shivaedev/jobs": minor
---

### Breaking

- A worker takes one job at a time instead of ten, and `batchSize` is gone. Delete it from `worker`, and delete `worker: { batchSize: 1 }` whole. To work through many quick jobs faster, raise `localConcurrency`.
- `PgBossClient` no longer lists `complete` and `fail`, and `JobTarget` is gone. A client you supply through `JobsClientFactory` can drop both methods.

### Fixed

- Every job has the full `expireInSeconds` of its queue. Before, up to ten jobs shared one deadline, so a slow job could use up the time of those behind it, and they counted as failed without having run.
