---
"@shivaedev/test": minor
---

### Breaking

- `@shivaedev/test`: `eventually` and `EventuallyOptions` are removed, with the `@shivaedev/test/eventually.ts` module. Stories and kits wait on the engine's own signal, such as a `Deferred` the engine completes, `story.runUntil` or the screen driver's `settle()`. For PostgreSQL catalog state that sends no signal, use `observeUntil(read, settled, waitingFor)` from `@shivaedev/test-sql/server/observeUntil.ts`: return the value from `read`, give the ready condition as `settled`, and handle its typed `NeverSettled` failure in place of the last failure of the retried effect.
