---
"@shivaedev/jobs": minor
---

### Changed

- A queued job starts at once in every app, also when another process enqueued it, and so does a delayed job, deferral or retry that comes due. A worker used to find it at its next poll, up to two seconds later. That poll stays as a safety net. Existing queues switch over when the first process with this version starts. Each process with a `pgBossLayer` holds one more PostgreSQL connection for this, also one that only enqueues.

### Breaking

- `queue.notify` and the `useListenNotify` option of `pgBossLayer` are gone, because both are always on. Delete `notify: true` from your queues and `useListenNotify: true` from `pgBossLayer`.
- `worker.notifyPollingIntervalSeconds` is gone, because `worker.pollingIntervalSeconds` now sets the one poll, two seconds by default. Delete it, or rename it to `pollingIntervalSeconds` if you need another interval than two seconds.
