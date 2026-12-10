---
"@shivaedev/test-kits": minor
"@shivaedev/test-story": minor
---

### Added

- `@shivaedev/test-story`: The HTTP visitor from `httpVisitor` has a `cookies()` readout that returns the cookies it holds at the story clock's current time, each with its name, decoded value, domain, path and `httpOnly`, `secure` and `sameSite` flags. A kit no longer needs its own cookie jar to see what a visitor holds.
- `@shivaedev/test-story`: The HTTP visitor has `rpc(group)`, which returns an Effect RPC client for the group whose calls go out through the visitor's own request path, so they carry its cookies, public host and scheme through its edge. A kit no longer hand-writes a fetch bridge to call RPC as a visitor.
- `@shivaedev/test-kits`: `sessionCookie(cookies)` from `@shivaedev/test-kits/identity/sessionCookie.ts` picks the Better Auth session cookie, under its plain or `__Secure-` name, from any list of named cookies, such as a visitor's `cookies()` readout.
- `@shivaedev/test-kits`: The jobs testing controller has `runUntilIdle()`. It runs the controller's own workers until every registered queue is idle, waking them on each change so retries run without waiting for a polling interval, and returns `{ queue, id, failure }` for each job that failed during the run. On a controller with no workers of its own it waits for idle. It fails with `PgBossWaitError` after 20 seconds.

### Breaking

- `@shivaedev/test-kits`: The jobs testing controller no longer has `waitForIdle`. Replace `yield* testing.waitForIdle` with `yield* testing.runUntilIdle()`.
