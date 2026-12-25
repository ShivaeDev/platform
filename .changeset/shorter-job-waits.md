---
"@shivaedev/jobs": minor
"@shivaedev/test-kits": patch
---

### Breaking

- `@shivaedev/jobs`: `PgBossInspection` has `unfinishedJobs(queues)` in place of `busy(queues)`: every job of these queues that is not completed or cancelled, with `due` for one that a worker can take now. `busy` was true when a job was `due` or its `state` was `"active"`.

### Changed

- `@shivaedev/test-kits`: stories that wait for jobs run up to a fifth faster. A wait reads all queues with one query and wakes only the workers that have a job to run.
