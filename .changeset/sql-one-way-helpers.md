---
"@shivaedev/sql": minor
---

### Breaking

- `makeOrderedChildren` from `@shivaedev/sql/makeOrderedChildren.ts` and `ChildOrderError` from `@shivaedev/sql/orderedChildStatements.ts` are removed. Keep a position column on an ordinary repository and write `append`, `move` and `reorder` as native SQL inside `transact`, locking the parent row with `select ... for update`.
- `backfillPostgres` and `BackfillInsideTransaction` from `@shivaedev/sql/backfillPostgres.ts` are removed. Run each batch as its own `transact` that takes `advisoryXactLock`, reads the checkpoint, processes the rows and saves the checkpoint, and loop until a batch processes no rows.
- `deleteGroupsBatched` from `@shivaedev/sql/deleteGroupsBatched.ts` is removed. Delete children and parents with each repository's `delete` or `deleteBatched`, or with native SQL inside `transact`.
- `compositeRecordKey` from `@shivaedev/sql/compositeRecordKey.ts` is removed. A repository read pinned to the full key, such as `findById`, already listens on the key its writes announce; for a hand-built key, use `recordKey(table, compositeId(values))` from `@shivaedev/changes/keys.ts` with the stored values in `idColumn` order.
- `inValues` from `@shivaedev/sql/inValues.ts` is removed. Use native `sql.in(column, values)`, or ``sql`${column} in ${sql.in(values)}` `` for a qualified column; both match nothing for an empty list.
- `Model.Group` from `@shivaedev/sql/Model.ts`, `groupColumns` and `rowMapping` from `@shivaedev/sql/adapters/groupColumns.ts`, and `storageSchema` from `@shivaedev/sql/storageSchema.ts` are removed. Declare one model field per column, and decode rows with the model or field schema directly where you called `storageSchema`.
- Repositories no longer have `insertFromSelect` or `insertFromSelectOrIgnore`, and `InsertFromSelect`, `SelectWrites` and `makeInsertFromSelect` from `@shivaedev/sql/insertFromSelect.ts` are removed. Run `insert into ... select ... from (${yield* repository.select(query).statement}) as source` with native SQL inside `transact`, announcing the copied rows with `invalidateOnCommit`.
- `makeRepository` no longer accepts `conflictWhere`. Target a full unique constraint with `conflictColumns`, or write the partial-index `on conflict (...) where ...` statement with native SQL.
- `encodeGenerated` from `@shivaedev/sql/generatedValues.ts` takes only the model variant, and `makeUpsertDecoder` from `@shivaedev/sql/upsertResult.ts` takes only the model; drop the extra arguments. `InsertMany` takes only the model type parameter, and `ConflictWrites` takes the model and the excluded columns.
- `PositiveRowCount` and `runPurgeBatches` are no longer exported from `@shivaedev/sql/batchedDelete.ts`; use `deleteBatched`.
