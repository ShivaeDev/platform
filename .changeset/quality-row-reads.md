---
"@shivaedev/quality": minor
---

### Added

- A failed database read can no longer pass as a missing row, which showed a person's saved settings as never set. `effect/failure-honesty` reports `findById(…).pipe(Effect.option)`. Use `Effect.catchNoSuchElement`: it gives an `Option` too and keeps the other failures.
