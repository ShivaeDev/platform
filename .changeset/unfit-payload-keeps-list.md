---
"@shivaedev/admin": minor
---

### Breaking

- `@shivaedev/admin`: `data` of `JobsRow` and `JobsDeadLetter`, and of the jobs that `RegisteredQueues` returns, is an `Option`. Read the payload with `Option.match(row.data, …)`; `None` means that the stored payload no longer fits the queue's Schema.

### Fixed

- `@shivaedev/admin`: A failed job whose payload no longer fits its queue no longer hides the queue's other jobs. The jobs page lists it with its failure, says that the payload no longer fits, and offers no retry for it.
