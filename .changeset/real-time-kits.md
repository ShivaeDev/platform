---
"@shivaedev/quality": minor
---

### Added

- `tests/wait-on-events` also reports a clock that is read outside the story, such as `clock: Effect.runSync(DateTime.now)` on a story kit, and `DateTime.nowUnsafe()`. Such a story passes or fails by the hour and the date of the run. Give the kit a fixed `DateTime`, and wrap the work of a library that reads JavaScript's `Date`, such as Better Auth, in `withControlledDate`.
