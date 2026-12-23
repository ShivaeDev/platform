---
"@shivaedev/sql": minor
---

### Breaking

- `@shivaedev/sql`: `invalidateOnCommit` takes a list of keys only. Replace `invalidateOnCommit({ orders: [id] })` with `invalidateOnCommit([orders.item(id)])`, where `orders` is the table's `collection`. The type `InvalidationKeys` is gone; write `readonly unknown[]`.
- `@shivaedev/sql`: `advisoryXactLock` takes a text key only. Name the lock, as in `advisoryXactLock("import-books")`. Raw SQL that must meet it takes `pg_advisory_xact_lock(hashtextextended('import-books', 0))`.
- `@shivaedev/sql`: `where` of `makeFilter` takes the filter alone and always accepts `in` and comparisons. Delete the two booleans after it.
