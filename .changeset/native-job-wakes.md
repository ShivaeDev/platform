---
"@shivaedev/jobs": minor
"@shivaedev/platform": minor
"@shivaedev/test-kits": minor
---

### Breaking

- `@shivaedev/jobs`: The `pg-boss` peer moves from 12.40.1 to 12.42.1. Install `pg-boss@12.42.1`. Its schema moves from version 48 to 49: the first deploy runs one migration, which adds an index to the job tables, and a host in check mode reports the pg-boss component as pending until it runs. A process of the previous release that restarts after that migration refuses to start with `migrate: false`, so finish the deploy instead of restarting old processes.
- `@shivaedev/jobs`: pg-boss itself now wakes a worker when a deferred or retried job comes due, so the adapter's own wake is gone. This works on queues with `queue: { notify: true }` and a client with `useListenNotify: true`. On any other queue a retry or deferral now starts at the worker's next poll, two seconds apart by default; turn both options on where a long polling interval must not delay a retry.
- `@shivaedev/jobs`: `@shivaedev/jobs/server/adapters/defaultClientFactory.ts` is gone. Replace `defaultClientFactory(options)` with `new PgBoss(options)` from `pg-boss`.
- `@shivaedev/platform`: The `pg-boss` peer moves from 12.40.1 to 12.42.1. Install `pg-boss@12.42.1`.
- `@shivaedev/test-kits`: The `pg-boss` peer moves from 12.40.1 to 12.42.1. Install `pg-boss@12.42.1`.

### Changed

- `@shivaedev/jobs`: `burstWhenBatchFull`, which is on by default, now also drains a backlog at `batchSize: 1`, so a worker that takes one job at a time no longer waits for its poll between jobs. A batch size of two is no longer needed for that.
- `@shivaedev/jobs`: Shutdown waits at most two seconds for the closed connections to disconnect from PostgreSQL. It used to wait without a limit.
- `@shivaedev/test-kits`: `expireIn`, `expireAfter` and the controller's expiry no longer refuse to run on a pg-boss schema version they were not written for.
