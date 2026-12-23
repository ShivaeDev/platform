---
"@shivaedev/changes": minor
"@shivaedev/sql": minor
---

### Breaking

- `@shivaedev/changes`: `collection` no longer takes a fourth argument that names lists over several columns, such as `ownerDay` for one person's day. Instead of `collection("entries", Schema.Number, { ownerId: Schema.String }, { ownerDay: ["ownerId", "day"] })` write `collection("entries", Schema.Number, { ownerId: Schema.String })`, and announce `entries.bucket.ownerId("alice")` instead of `entries.bucket.ownerDay({ ownerId: "alice", day: 1 })`. Keep `bucket(Schema.String)` on `ownerId` in the model. A query that filters by both columns then runs again for every change to that owner's entries.
- `@shivaedev/sql`: a repository no longer has `select`, which built a statement to place inside native SQL. Read with `findMany`, or write the whole statement as native SQL.
- `@shivaedev/sql`: `@shivaedev/sql/ChangeDeclarations.ts` is gone, and what `changes` returns has only `record`. To test which keys a write announces, use `expectPublished` from `@shivaedev/test-kits/sql/testing.ts`.
