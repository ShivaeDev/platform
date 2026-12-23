---
"@shivaedev/sql": minor
---

### Breaking

- `changes` from `@shivaedev/sql/changes.ts` is gone: `invalidateOnCommit` from `@shivaedev/sql/transact.ts` does the same and takes the keys directly. Replace `changes({ notes: [notes.item(id)] }).record()` with `invalidateOnCommit([notes.item(id)])`, and put the keys of several tables into the one list. An option given to `record` becomes the second argument.
