---
"@shivaedev/sql": minor
"@shivaedev/quality": patch
---

### Changed

- `@shivaedev/quality`: the finding about SQL rows that are typed but not checked now says to read them with `readSql(Row)`.

### Breaking

- `@shivaedev/sql`: `readSql` takes the schema of one row first and gives back decoded rows, so it can also fail with a `SchemaError`. The form without a schema is gone. It is now the way to read rows with SQL of your own, also in place of `SqlSchema.findAll`, `findOne` and `findOneOption`. It takes the `SqlClient` itself: a read through a client `withoutTransforms()` provides that client, as in ``readSql(Row)`…`.pipe(Effect.provideService(SqlClient.SqlClient, sql))``.
  - Before: ``const rows = yield* Schema.decodeUnknownEffect(Schema.Array(Row))(yield* readSql`select …`)``
  - After: ``const rows = yield* readSql(Row)`select …` ``
  - Before: ``const rows = yield* SqlSchema.findAll({ execute: () => sql`select …`, Request: Schema.Void, Result: Row })(undefined)``
  - After: ``const rows = yield* readSql(Row)`select …` ``
