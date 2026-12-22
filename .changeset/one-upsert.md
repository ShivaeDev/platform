---
"@shivaedev/sql": minor
---

### Breaking

- A repository's `upsert` with `updateWhere` returns an `Option` of `{ row, inserted }` in place of the tagged `Inserted`, `Updated` or `Unchanged` result, as `insertOrIgnore` does. Replace `result._tag === "Updated"` with `Option.isSome(result) && !result.value.inserted`, and `result._tag === "Unchanged"` with `Option.isNone(result)`.
- `upsertMany` with `updateWhere` returns only the rows it wrote and no result for an unchanged row. It sends one statement for up to 1,000 rows, so a batch that would write the same row twice fails with `SqlError`; remove duplicates before the call.
- `UpsertResult` is gone. Import `UpsertFilter` from `@shivaedev/sql/UpsertFilter.ts` in place of `@shivaedev/sql/conditionalUpsert.ts`.

### Changed

- A conditional upsert's trace span ends in `.upsert` or `.upsertMany`, as an unconditional one's does.
