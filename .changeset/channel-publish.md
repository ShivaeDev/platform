---
"@shivaedev/changes": minor
"@shivaedev/sql": minor
---

### Breaking

- `@shivaedev/changes`: a channel from `makeChannel` no longer has `Observer` and `CommittedSink`, and `@shivaedev/changes/observe.ts` is gone. Watch the changes inside `publish`, and pass what should run after a commit as the option `publishCommitted`.
- `@shivaedev/sql`: `ChangeObserver` runs as part of the delivery, so an observer that throws now stops that delivery, and the error is logged.
