---
"@shivaedev/changes": minor
"@shivaedev/sql": minor
---

### Breaking

- `@shivaedev/changes`: `collection` no longer takes a fourth argument that names lists over several columns, such as `ownerDay` for one person's day. Mark one of the columns with `bucket`; a query that filters by several then listens on that column's list.
- `@shivaedev/sql`: a repository no longer has `select`, which built a statement to place inside native SQL. Read with `findMany`, or write the whole statement as native SQL.
- `@shivaedev/sql`: `@shivaedev/sql/ChangeDeclarations.ts` is gone, and what `changes` returns has only `record`. To test which keys a write announces, use `expectPublished` from `@shivaedev/test-kits/sql/testing.ts`.
