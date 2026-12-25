---
"@shivaedev/admin": minor
---

### Breaking

- The Jobs page and `list_failed_jobs` read every figure with the operation `health`. The operation `counts`, `QueueCounts`, `jobsKeys.counts` and `RegisteredQueues.counts` are gone; a queue's figures are in `health().jobs`.

### Changed

- The Jobs page no longer shows the total of a queue, which also counted finished jobs. Its figures for a queue refresh together with the health above them.
