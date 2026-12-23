---
"@shivaedev/test-sql": minor
---

### Added

- `@shivaedev/test-sql`: `heldLock(lock)` from `server/heldLock.ts` holds a lock while a story goes on, so that a save stays on its way until `release`. It replaces the pair of `Deferred`s and the forked transaction that an app wrote for this.
