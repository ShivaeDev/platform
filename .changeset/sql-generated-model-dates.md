---
"@shivaedev/sql": minor
---

### Added

- Repository inserts and complete updates may leave out fields that the model variant generates. `Model.DateTimeInsertFromDate` and `Model.DateTimeUpdateFromDate` are filled from the fiber's `Clock` by the variant's native constructor on `insert`, `insertVoid` and `insertMany`, and `Model.DateTimeUpdateFromDate` is filled on `update`. Before this, an insert without them failed with `SchemaError: Missing key`. A value the caller passes is kept. Column-limited updates still write only the columns they name and leave `updatedAt` unchanged; use a complete `update` to set it from the clock.
