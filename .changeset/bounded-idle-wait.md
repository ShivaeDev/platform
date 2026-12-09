---
"@shivaedev/test-kits": minor
---

### Breaking

- `@shivaedev/test-kits`: The jobs testing controller's `waitForIdle` gives up after 20 seconds on the caller's Effect clock and fails with `PgBossWaitError`, whose message names each unfinished job in the registered queues with its state and stored failure. Its error type is now `PgBossTestingError | PgBossWaitError`; a kit that wrapped `waitForIdle` in its own timeout or diagnostic guard can delete it.
