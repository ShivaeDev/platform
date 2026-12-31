---
"@shivaedev/test-sql": minor
"@shivaedev/skills": patch
---

### Added

- `@shivaedev/test-sql`: `everyOrder` runs calls at once in every order in which their statements can meet, and fails the story when one of them ends as the calls never do one after the other. It prints the statements that led there.

### Breaking

- `@shivaedev/test-sql`: Remove `raceWithLock`. Give the same calls to `everyOrder` from `@shivaedev/test-sql/server/everyOrder.ts` as `calls`, prepare their data in `given` and read the result in `ending`. It needs no lock, no pool size and no `count`, and it returns the outcomes instead of one result for each call. For a story about somebody who waits behind a certain lock, use `heldLock` and `waitForBlockedSessions`.

### Changed

- `@shivaedev/skills`: The story-testing skill sends stories about two people at once to `everyOrder`.
- `@shivaedev/test-sql`: `heldLock` runs its statement through `transact`, so a repository can write in it.
