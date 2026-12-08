---
"@shivaedev/test": minor
"@shivaedev/quality": patch
"@shivaedev/skills": patch
---

### Breaking

- `@shivaedev/test`: `eventually` and `EventuallyOptions` are removed, with the `@shivaedev/test/eventually.ts` module. Stories and kits wait on the engine's own signal, such as a `Deferred` the engine completes, `story.runUntil` or the screen driver's `settle()`. For PostgreSQL catalog state that sends no signal, use `observeUntil(read, settled, waitingFor)` from `@shivaedev/test-sql/server/observeUntil.ts`: return the value from `read`, give the ready condition as `settled`, and handle its typed `NeverSettled` failure in place of the last failure of the retried effect.

### Changed

- `@shivaedev/quality`: `tests/wait-on-events` no longer reports calls to `eventually` from `@shivaedev/test/eventually.ts`, because that module is removed. Its message now lists "polling with repeated reads or waitFor" in place of "polling with eventually or waitFor". A local helper named `eventually` is still judged by its body.
- `@shivaedev/skills`: the story-testing skill no longer names `eventually` among the forbidden waits; real sleeps, wall-clock polling, `Date.now()`, real timers and fake timers stay forbidden.
