---
"@shivaedev/jobs": minor
---

### Breaking

- `queue` takes only `policy`, `expireInSeconds`, `retryLimit`, `retryDelay`, `retryBackoff` and `retryDelayMax`.
  - Delete `heartbeatSeconds`, `warningQueueSize`, `deleteAfterSeconds` and `retentionSeconds`. `expireInSeconds` alone bounds an attempt. `JobContext` no longer has `heartbeatSeconds`.
  - Delete `maxDeferrals`. Every job may defer ten times.
  - Delete `partition`. The schema upgrade no longer covers partitioned queues, so before you upgrade, give such a queue a new name and list the old name in `retired`.
- `queue.policy` no longer accepts `short` or `key_strict_fifo`. Write `stately` instead, which also holds one waiting job per key and runs one job per key at a time. It does not run a key's jobs in strict order. PostgreSQL keeps the policy of a queue that exists, so give the queue a new name and list the old name in `retired`.
- `worker` takes only `batchSize` and `localConcurrency`. Delete every other option: a worker fetches again at once after a full batch and polls every two seconds. Import the `WorkerOptions` type from `@shivaedev/jobs/server/WorkerOptions.ts`.
- `enqueue` no longer takes `priority`, `group`, `deadLetter`, `singletonSeconds` or `singletonNextSlot`. Delete them. To drop duplicates, give the queue a `key` and a policy such as `singleton`; nothing replaces the time slot of `singletonSeconds`.
- A schedule no longer takes `missed`. Delete it.
- `pgBossLayer` takes only `connectionString`, `max`, `migrate`, `schema` and `stop: { timeout }`, and `connectionString` is required. Delete every other option. Delete `graceful: true` from `stop`: a stop always lets running jobs finish until the timeout.
- `PgBossClient` declares every function as required. A client from `JobsClientFactory` that lacks one no longer compiles, so implement it.
