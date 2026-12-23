---
"@shivaedev/sql": minor
---

### Breaking

- `@shivaedev/sql`: `changes` from `@shivaedev/sql/changes.ts` is gone. `invalidateOnCommit` from `@shivaedev/sql/transact.ts` does the same and takes the keys as one list:
  - `changes({ notes: [notes.item(id)] }).record()` becomes `invalidateOnCommit([notes.item(id)])`.
  - `changes({ notes: [notes.item(id)], lists: [lists.item(listId)] }).record()` becomes `invalidateOnCommit([notes.item(id), lists.item(listId)])`.
  - `.record({ publication: "local" })` becomes the second argument of `invalidateOnCommit`.
