---
"@shivaedev/sql": minor
---

### Breaking

- `invalidateOnCommit` takes the keys of a collection, such as `notes.list`, `notes.item(id)` or `notes.bucket.listId(id)`, and no longer any value. A name written as text kept compiling after its collection was renamed, and live updates stopped without a word. Pass the collection's key instead, and type a helper that hands keys on as `readonly Key[]` from `@shivaedev/changes/keys.ts`.
