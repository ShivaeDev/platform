---
"@shivaedev/sql": minor
---

### Breaking

- `@shivaedev/sql`: `changes` from `@shivaedev/sql/changes.ts` is gone. `invalidateOnCommit` from `@shivaedev/sql/transact.ts` does the same, and takes the keys as one list.
  - Before: `yield* changes({ notes: [notes.item(id)], lists: [lists.item(listId)] }).record()`
  - After: `yield* invalidateOnCommit([notes.item(id), lists.item(listId)])`
  - Before: `yield* changes({ notes: [notes.item(id)] }).record({ publication: "local" })`
  - After: `yield* invalidateOnCommit([notes.item(id)], { publication: "local" })`
