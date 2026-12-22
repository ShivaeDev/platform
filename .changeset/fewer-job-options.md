---
"@shivaedev/jobs": minor
---

### Breaking

- `queue` takes only `policy`, `expireInSeconds`, `retryLimit`, `retryDelay`, `retryBackoff` and `retryDelayMax`. Remove `partition`, `heartbeatSeconds`, `warningQueueSize`, `deleteAfterSeconds`, `retentionSeconds` and `maxDeferrals`. A job may defer ten times. The schema upgrade no longer covers partitioned queues, so retire those before you upgrade. `JobContext` no longer has `heartbeatSeconds`.
- `queue.policy` no longer accepts `short` or `key_strict_fifo`. Use `stately`, which also holds one waiting job per key and runs one job per key at a time. It does not run a key's jobs in strict order. PostgreSQL keeps the policy of a queue that exists, so give the queue a new name and list the old name in `retired`.
- `worker` takes only `batchSize` and `localConcurrency`. Remove every other option. Import the `WorkerOptions` type from `@shivaedev/jobs/server/WorkerOptions.ts`. A worker still fetches again at once after a full batch and polls every two seconds.
- Enqueueing no longer takes `priority`, `group`, `deadLetter`, `singletonSeconds` or `singletonNextSlot`, and a schedule no longer takes `missed`.
- `pgBossLayer` takes only `connectionString`, `max`, `migrate`, `schema` and `stop: { timeout }`, and `connectionString` is required. Remove `graceful: true` from `stop`: a stop always lets running jobs finish until the timeout.
- `PgBossClient` declares every function as required. A client from `JobsClientFactory` that lacks one no longer compiles.
