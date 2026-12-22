---
"@shivaedev/jobs": minor
---

### Breaking

- `@shivaedev/jobs`: `decodeJob` and `decodeJobs` return `data` as an `Option`, and no longer fail with `PgBossPayloadError`. Read the payload with `Option.match(job.data, …)`; `None` means that the stored payload no longer fits the queue's Schema.

### Fixed

- `@shivaedev/jobs`: One job whose payload no longer fits its queue no longer hides the other jobs that `decodeJobs` reads.
