---
"@shivaedev/changes": minor
---

### Breaking

- `@shivaedev/changes`: `collectionInvalidationKeys` is gone, because a list key now refreshes every query on its table, also those on one row or one bucket. Write `notes.list` in place of `...collectionInvalidationKeys("notes")`.
