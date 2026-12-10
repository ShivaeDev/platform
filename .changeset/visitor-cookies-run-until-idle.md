---
"@shivaedev/test-kits": minor
"@shivaedev/test-story": minor
---

### Added

- `@shivaedev/test-story`: The HTTP visitor from `httpVisitor` has a `cookies()` readout that returns the cookies it holds at the story clock's current time, each with its name, decoded value, domain, path and `httpOnly`, `secure` and `sameSite` flags. A kit no longer needs its own cookie jar to see what a visitor holds.
- `@shivaedev/test-kits`: The jobs testing controller has `runUntilIdle()`. It runs the controller's own workers until every registered queue is idle, waking them on each change so retries run without waiting for a polling interval, and returns `{ queue, id, failure }` for each job that failed during the run. It uses the same 20-second guard and `PgBossWaitError` as `waitForIdle`.
