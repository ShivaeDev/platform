---
"@shivaedev/sql": minor
---

### Added

- `insertOrFind(row)` saves a row, or answers with the one that is already stored under the same key, as `{ row, inserted }`. It replaces `insertOrIgnore` followed by `findById`. Another owner's row under the same id is not shown: the call fails with `NoSuchElementError`. A repository has it when its `conflictColumns` are part of its `idColumn`.
