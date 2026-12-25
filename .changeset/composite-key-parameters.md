---
"@shivaedev/changes": minor
"@shivaedev/sql": minor
---

### Breaking

- `@shivaedev/sql`: `readSql` no longer fails with `MultiColumnKeyParameter`. A composite row key that is bound as one parameter still never reaches the database: the read now stops with a defect that has the same message, and the editor no longer marks it. Delete a `catchTag` for it, bind each column's value and declare the key in the query's `reads`.
- `@shivaedev/changes`: Remove the types `CompositeItemKey` and `SingleColumnItemKey`. `collection(…).item(id)` returns `ItemKey` for every id.
