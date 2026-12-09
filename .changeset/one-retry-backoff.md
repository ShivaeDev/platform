---
"@shivaedev/errors": minor
"@shivaedev/test-story": minor
"@shivaedev/sql": minor
"@shivaedev/contract": patch
"@shivaedev/react": patch
"@shivaedev/discord": patch
"@shivaedev/supervisor": patch
"@shivaedev/pr-watch": patch
"@shivaedev/quality": patch
---

### Added

- `@shivaedev/errors`: `backoff(first, maximum)` from `backoff.ts` is the schedule for asking again after a transient failure. Each wait doubles from `first` until it reaches `maximum`, and every wait, including the waits at `maximum`, lasts between four fifths and six fifths of its delay.
- `@shivaedev/test-story`: `randomDraw(draw)` from `server/randomDraw.ts` is a Layer of Effect's `Random` whose every double draw is `draw`, so a story can state the exact waits of a jittered schedule. `nextIntBetween`, `nextBetween`, `nextBoolean`, `choice` and `shuffle` read the double draw, so they read `draw` too; only `Random.nextInt` still draws from the `Random` it replaces.

### Changed

- `@shivaedev/contract`: the live socket reconnects on `backoff`, from half a second up to five seconds. Each wait now doubles, where it used to grow by half. Live query retries keep their schedule, now drawn from `backoff`.
- `@shivaedev/react`: `authSession` jitters the waits between failed session checks, so clients that lost the server together ask again at different times. The waits still double from 1 second up to 30 seconds. `deployUpdate` subscribes to the host version again on `backoff` from half a second up to five seconds, where it used to ask every half second, so the open tabs of one deploy no longer ask again in step.
- `@shivaedev/discord`: gateway reconnects wait on `backoff` from one second up to one minute. The jitter now also applies at the cap, so a wait there lasts between 48 and 72 seconds instead of exactly one minute. REST retries keep their half-second start.
- `@shivaedev/supervisor`: restart delays are jittered, and the `backoff` state's `delay` is the jittered wait. They still double from `initial` up to `maximum`.
- `@shivaedev/sql`: the PostgreSQL change listener reconnects on `backoff` from one second up to ten seconds, where it used to wait one second each time.
- `@shivaedev/pr-watch`: retries during a GitHub outage wait on `backoff` from the poll interval up to five minutes, so each wait is jittered, at five minutes too.
- `@shivaedev/quality`: `effect/failure-honesty` points a reconnect loop that must not stop at `backoff` from `@shivaedev/errors/backoff.ts` instead of `Schedule.spaced(...)`.

### Breaking

- `@shivaedev/sql`: `PostgresChangesOptions` no longer takes `retryDelay`. Remove the option; the listener now reconnects on the shared `backoff`.
