---
"@shivaedev/admin": minor
"@shivaedev/jobs": minor
---

### Breaking

- `@shivaedev/admin`: `data` of `JobsRow` and `JobsDeadLetter`, and of the jobs that `RegisteredQueues` returns, is an `Option`. Read the payload with `Option.match(row.data, …)`; `None` means that the stored payload no longer fits the queue's Schema.
- `@shivaedev/jobs`: `readJobFailure(output)` takes only the output and returns `JobFailure | null`. Delete the queue argument and the `yield*`.

### Changed

- `@shivaedev/jobs`: `PgBossPayloadError` has a message that names the queue. A job that fails because its payload does not fit stores this message.

### Fixed

- `@shivaedev/admin`: A failed job whose payload no longer fits its queue no longer hides the queue's other jobs. The jobs page lists it with its failure and says that the payload no longer fits.
- `@shivaedev/jobs`: A job whose stored failure cannot be read no longer hides the other jobs of its listing, and an operator can retry it. Its failure reads as `UnreadableFailure`.
