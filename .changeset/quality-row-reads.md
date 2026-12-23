---
"@shivaedev/quality": minor
---

### Added

- `effect/failure-honesty` reports `findById(…).pipe(Effect.option)`, because a failed or unreadable read then counts as a missing row. Use `Effect.catchNoSuchElement`, which gives an `Option` too and keeps the other failures.
