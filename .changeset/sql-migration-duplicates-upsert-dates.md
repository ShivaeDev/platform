---
"@shivaedev/sql": minor
---

### Added

- `@shivaedev/sql`: `upsert` fills `Model.DateTimeInsertFromDate` and `Model.DateTimeUpdateFromDate` from the fiber's `Clock` when it inserts, like `insert`. When it hits the conflict it writes only its `updateColumns`, so it sets `updatedAt` from the clock only when `updateColumns` lists `updatedAt`, and it keeps the stored `createdAt`.
