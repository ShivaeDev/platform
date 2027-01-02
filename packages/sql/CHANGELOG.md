# Changelog

## 0.82.1 - 2027-01-02

### Changed

- Update `@shivaedev/errors` from 0.26.5 to 0.26.6.

## 0.82.0 - 2027-01-02

### Added

- `daterange(Days)` from `daterange.ts` keeps a span in a `daterange` column, so an `exclude` constraint refuses that two people take one day. `keepDeleted` works on a table with such a constraint. `mapSqlError` no longer needs a `fallback`: every other error stays as it is.

### Fixed

- `transact` tries again after a deadlock that the code inside died of, so an account is deleted also when somebody else changes the group in the same moment.

## 0.81.3 - 2027-01-01

### Fixed

- Two people who press at the same second no longer both win. Inside `transact`, `findById` and `findOne` keep the row that they read until the transaction ends, so a command that reads, decides and writes meets the other one's change. Nothing to change in your app; a read by which a command decides belongs inside its `transact`.

## 0.81.2 - 2027-01-01

### Changed

- Update `@shivaedev/changes` from 0.21.0 to 0.21.1.
- Update `@shivaedev/errors` from 0.26.4 to 0.26.5.

## 0.81.1 - 2027-01-01

### Changed

- Publish internal changes that other packages of this release build on.

## 0.81.0 - 2027-01-01

### Changed

- The message of `OptimisticConcurrencyError` says which table, which version was expected, and whether somebody else saved the row or there is none.

### Breaking

- A model with both `owner` and `sharedWith` says that the group loses the row when the person deletes their account: `owner(Schema.String, { groupLosesIt: true })`. That is right for a membership or a vote. Where the group still needs the row, such as a loan that is out, take `owner` away, write `Schema.NullOr(Schema.String)`, and in a new migration drop `not null` and change the foreign key to `on delete set null`.
- A table is one call, `export const Books = defineRepository(Book, { table: "books" })`, and `makeRepository` is gone. To move a repository:
  1. Write the model first and one object of options. `table` is the old `tableName`, or the old `collection` itself when the client reads the table. The `id` of the service goes; code that lists it in a type names `"table books"`.
  2. Delete `versionColumn`, `idColumn: "id"`, and `conflictColumns` that repeat the key. A number named `version` that an insert leaves out counts the edits by itself, and two rows with one key are the same by themselves.
  3. Where the old form had `idColumn: ["id", "ownerId"]`, look at the primary key in the migrations. If `id` alone is unique, delete the option. If the key has both columns, keep it, and delete `conflictColumns: ["id"]`. Never delete only one of the two.
  4. An `initialize` that only named several repositories becomes one `defineRepository` for each table, and its layers go into `services` with `Layer.mergeAll`. An operation of its own becomes an `Effect.fn` function that yields the repositories it needs. Where the table must stay hidden behind such operations, keep a service and give its layer the repository with `Layer.provide(Books.layer)`.
  5. Type check, then run one test that starts the app. It names every key that the database does not back.

## 0.80.1 - 2027-01-01

### Changed

- A migration that the database knows under another name says that the database belongs to another app or branch, and how to give this one its own.

## 0.80.0 - 2027-01-01

### Breaking

- An entry of `where` that may be `undefined` does not compile, and an `undefined` that gets there is refused, because it used to find every row. For a filter that somebody may leave empty, leave the entry out: `where: { ...(tag === undefined ? {} : { tag }), userId }`.

## 0.79.1 - 2027-01-01

### Fixed

- A model that writes `details: jsonb(Details)` or `json(Details)` sends the plain value to a client, where it sent PostgreSQL's wrapper around it. The long form, `Model.Field` with the schema four times, is not needed.

## 0.79.0 - 2027-01-01

### Fixed

- An `owner` inside `Model.FieldOption` or another transformation counts. Before, those rows were missing in the copy of a person's data and stayed when they deleted their account.

### Breaking

- Every read, change and delete of a table with an `owner` says whose rows it means, or does not compile. This changes only an app's server; its screens stay as they are, on React and on Effect UI.
  - A list: add the owner to `where`, as in `findMany({ where: { userId } })`. The same goes for `findOne`, `count`, `aggregate`, `latestPerGroup`, `recentlyDeleted`, `restore` and a `delete` with a filter.
  - One row: `findById({ id, userId })`, `update({ id, title, userId }, …)` and `delete({ id, userId })`, also when `idColumn` is only `id`. `idColumn: ["id", "userId"]` can become the plain `id` again. A collection's `item(id)` then takes the plain id as well.
  - Everybody's rows, in a job, an admin page or a public page: `where: { userId: anyone }`, from `@shivaedev/sql/anyone.ts`. A job that got only an id reads the row with `findOne({ where: { id, userId: anyone } })` and then knows its owner. Never take an id from the browser this way, unless the next line checks who may see the row.
  - Rows of a list, a family or a team have no owner. Mark that column with `sharedWith` from `@shivaedev/sql/sharedWith.ts`; reads, changes and deletes then name it in the same way. Beside an `owner`, mark it only when everybody in the group may see every one of those rows: a surprise is not shared with the family.
- `upsert` and `upsertMany` leave a row alone that is somebody else's and stop with a defect. To take it over on purpose, such as a phone that another person signs in on, add `updateWhere: { userId: anyone }`.
- `delete` and `restore` refuse an entry that is `undefined`, because a lost id would take everything that the rest of the filter matches.
- `insertOrFind` is there only when `conflictColumns` are part of `idColumn`.
- `allRows` is gone. Name the rows, or write `` sql`delete from …` ``.

## 0.78.3 - 2026-12-31

### Changed

- Update `@shivaedev/errors` from 0.26.2 to 0.26.3.

## 0.78.2 - 2026-12-31

### Changed

- `insertMany`, `insertManyOrIgnore` and `upsertMany` ask the database nothing when they get no rows. They used to begin and commit a transaction, or set and release a savepoint inside one. In Tally's tests that was one statement in 13.

## 0.78.1 - 2026-12-31

### Fixed

- Name the line of the app that called `readSql` when its query fails.

## 0.78.0 - 2026-12-31

### Breaking

- `invalidateOnCommit` takes the keys of a collection, such as `notes.list`, `notes.item(id)` or `notes.bucket.listId(id)`, and no longer any value. A name written as text kept compiling after its collection was renamed, and live updates stopped without a word. Pass the collection's key instead, and type a helper that hands keys on as `readonly Key[]` from `@shivaedev/changes/keys.ts`.

## 0.77.2 - 2026-12-31

### Changed

- `transact` runs its work once more when somebody else changed the rows underneath: a value that was just taken, a row that is gone, a deadlock. The second person then gets the application's own answer instead of "internal server error". A clash that is still there the second time fails as before, and an error of your own never runs again. A call to another service inside `transact` can therefore happen twice; make it after the transaction, or enqueue a job.

## 0.77.1 - 2026-12-31

### Changed

- Align published dependency requirements with the workspace.

## 0.77.0 - 2026-12-31

### Added

- `packageTables` from `@shivaedev/sql/packageTables.ts` makes the schema component of a package that brings its own tables: it creates them under a lock in one transaction, and says what is missing.

## 0.76.0 - 2026-12-25

### Breaking

- `ChangeObserver` runs as part of the delivery, so an observer that throws now stops that delivery, and the error is logged.
- `makeRepository` takes no `spanPrefix`. Delete it. The spans of a repository carry its table's name, such as `notes.findMany`.

## 0.75.0 - 2026-12-25

### Added

- `keepDeleted("lists")` from `@shivaedev/sql/keepDeleted.ts` in a migration, and `keepsDeleted: true` on the repository, let people take a delete back for 30 days. `delete` then sets the row aside, `recentlyDeleted({ where })` lists what was deleted, and `restore({ id })` brings it back with everything that belongs to it. Queries that name the table no longer find such a row, also not SQL that you write yourself. The [guide](https://github.com/ShivaeDev/platform/blob/main/packages/sql/docs/recently-deleted.md) says what to check in the rest of your SQL.

## 0.74.0 - 2026-12-25

### Changed

- `applyPostgresSettings` compares a declared setting with what `show` prints, or with the bare number. A value in another spelling, such as `jit: "true"` or `work_mem: "4096kB"`, is written again at each start.

### Breaking

- `readSql` no longer fails with `MultiColumnKeyParameter`. A composite row key that is bound as one parameter still never reaches the database: the read now stops with a defect that has the same message, and the editor no longer marks it. Delete a `catchTag` for it, bind each column's value and declare the key in the query's `reads`.
- Remove `deleteBatched` from repositories. Delete with SQL inside `transact` and announce the table once with `invalidateOnCommit([table.list])`, or use `delete({ … })` with a filter when the rows are few. A run that must not overlap another one takes `advisoryXactLock` first.
- Remove the second argument of `clientOptions`, `{ snakeCase }`. For columns that are named like the fields, pass `transformQueryNames: identity` and `transformResultNames: identity` in the first one.

## 0.73.0 - 2026-12-25

### Added

- `rowText` from `@shivaedev/sql/rowText.ts` writes a row that a model encoded as JSON, with each `int8` value as text.

## 0.72.1 - 2026-12-24

### Changed

- Update `@shivaedev/errors` from 0.25.0 to 0.25.1.

## 0.72.0 - 2026-12-24

### Added

- `insertOrFind(row)` saves a row, or answers with the one that is already stored under the same key, as `{ row, inserted }`. It replaces `insertOrIgnore` followed by `findById`. Another owner's row under the same id is not shown: the call fails with `NoSuchElementError`. A repository has it when its `conflictColumns` are part of its `idColumn`.

## 0.71.0 - 2026-12-24

### Added

- `owner(schema, { device: true })` marks a row that stands for one of a person's devices. Identity deletes these rows when the person gets a new password.

### Fixed

- `mapSqlError` also maps an exclusion constraint by its name, such as the one that refuses two bookings at overlapping times.

## 0.70.1 - 2026-12-24

### Changed

- Update `@shivaedev/errors` from 0.24.0 to 0.25.0.

## 0.70.0 - 2026-12-23

### Breaking

- `advisoryXactLock` outside a transaction ends with a defect that says to run it inside `transact()`, and the error `AdvisoryLockOutsideTransaction` is gone. Before, a command that took the lock did not pass `pnpm generate`. Delete a `catchTag("AdvisoryLockOutsideTransaction", …)` around it.

## 0.69.0 - 2026-12-23

### Breaking

- `readSql` takes the schema of one row first and gives back decoded rows, so it can also fail with a `SchemaError`. The form without a schema is gone. It is now the way to read rows with SQL of your own, also in place of `SqlSchema.findAll`, `findOne` and `findOneOption`. It takes the `SqlClient` itself: a read through a client `withoutTransforms()` provides that client, as in ``readSql(Row)`…`.pipe(Effect.provideService(SqlClient.SqlClient, sql))``.
  - Before: ``const rows = yield* Schema.decodeUnknownEffect(Schema.Array(Row))(yield* readSql`select …`)``
  - After: ``const rows = yield* readSql(Row)`select …` ``
  - Before: ``const rows = yield* SqlSchema.findAll({ execute: () => sql`select …`, Request: Schema.Void, Result: Row })(undefined)``
  - After: ``const rows = yield* readSql(Row)`select …` ``

## 0.68.3 - 2026-12-23

### Changed

- Update `@shivaedev/service` from 0.10.2 to 0.11.0.

## 0.68.2 - 2026-12-23

### Changed

- Update `@shivaedev/changes` from 0.18.0 to 0.18.1.

## 0.68.1 - 2026-12-23

### Changed

- Update `@shivaedev/changes` from 0.17.0 to 0.18.0.

## 0.68.0 - 2026-12-23

### Fixed

- the message about missing migrations names the command to run, `pnpm migrate`.

### Breaking

- `migratePostgres`, `assertPostgresMigrations` and `pendingPostgresMigrations` take no `release` any more, and `postgresRelease.ts` and `makeWorkerRelease.ts` are gone. Delete the option. `release` in the `migrations` of the app host and the worker host stays as it is. A program that calls `coordinateWorkerRelease` without that host adds `workerTable()` from `@shivaedev/sql/workerTable.ts` to the `components` of its `migratePostgres`.
- `changes` from `@shivaedev/sql/changes.ts` is gone. `invalidateOnCommit` from `@shivaedev/sql/transact.ts` does the same, and takes the keys as one list.
  - Before: `yield* changes({ notes: [notes.item(id)], lists: [lists.item(listId)] }).record()`
  - After: `yield* invalidateOnCommit([notes.item(id), lists.item(listId)])`
  - Before: `yield* changes({ notes: [notes.item(id)] }).record({ publication: "local" })`
  - After: `yield* invalidateOnCommit([notes.item(id)], { publication: "local" })`
- a `ChangeObserver` gets the list of published keys, and no event any more.
  - Before: `Effect.provideService(ChangeObserver, (event) => (event._tag === "Published" ? look(event.changes) : Effect.void))`
  - After: `Effect.provideService(ChangeObserver, (keys) => look(keys))`
  - An observer that ignores its argument, such as `() => refresh()`, still compiles, but it is called only when keys are published, and no longer when they are recorded or rolled back.

## 0.67.0 - 2026-12-23

### Fixed

- Two migrations with the same number are both named in the message, also when they come from two modules.
- A filter with a wrong value names its field and operator, as in `at ["note"]["gt"]`. Before, the error said only which type was expected.
- During a deployment, the new worker now always waits until the old one has finished its running jobs. It could start too early when several modules of an app have jobs.
- a transaction whose connection is lost, such as when the database restarts, now fails with a `SqlError`. Before, it ended as a defect: `onSqlError` of `transact` was not asked, and the person got an unexpected error instead of the application's own answer.
- with `migrations.release` set, the workers of a process start again by themselves after the database was away. Before, an outage of about a second stopped all jobs of the process until somebody restarted it.

### Breaking

- An `update` or `updateVoid` of a whole row always sets a field such as `Model.DateTimeUpdateFromDate` to now, also when the row was read before and still holds its old time. The type no longer accepts such a field written out by hand. To store a time of your own, name the field: `books.update({ id, updatedAt }, { columns: ["updatedAt"] })`.
- **The compiler does not report this one:** an `upsert` or `upsertMany` whose `updateColumns` leaves such a field out used to keep the stored time, and now sets it to now. A field that is listed still takes the value of the row that comes in.
- The pool option `minConnections`, which no app set, and the modules `MigrationStartedAt.ts` and `postgresRelease` of `postgresRelease.ts` are gone. `migratePostgres` with `release` still records the release.
- `postgresLayer`, and with it `appDatabase` and `appHost`, no longer provides the `PgPool` service. For a connection of your own, take `reserve` from `SqlClient`; for the use of the pool, read `poolStats` of `PgClient`.
- a repository no longer has `select`, which built a statement to place inside native SQL. Read with `findMany`, or write the whole statement as native SQL.
- `@shivaedev/sql/ChangeDeclarations.ts` is gone, and what `changes` returns has only `record`. To test which keys a write announces, use `expectPublished` from `@shivaedev/test-kits/sql/testing.ts`.
- `postgresChanges` takes no `heartbeatInterval`, `heartbeatTimeout` or `connectionSetting`, and `PostgresListenerError` is gone; delete them, a lost connection is replaced as before.
- `invalidateOnCommit` takes a list of keys only. Replace `invalidateOnCommit({ orders: [id] })` with `invalidateOnCommit([orders.item(id)])`, where `orders` is the table's `collection`. The type `InvalidationKeys` is gone; write `readonly unknown[]`.
- `advisoryXactLock` takes a text key only. Name the lock, as in `advisoryXactLock("import-books")`. Raw SQL that must meet it takes `pg_advisory_xact_lock(hashtextextended('import-books', 0))`.
- `where` of `makeFilter` takes the filter alone and always accepts `in` and comparisons. Delete the two booleans after it.

## 0.66.1 - 2026-12-23

### Changed

- `migratePostgres` waits five seconds for a lock when you give no `lockTimeout`, as `migrateApp` always did.

### Fixed

- A worker's heartbeat never goes back to an earlier time. In a story that moves the clock it could, and a new release then took over the jobs while the old worker was still busy.
- Changing only some columns with `update(…, { columns: […] })` or `updateVoid` now also writes what the model generates for every update, such as the `updatedAt` of `Model.DateTimeUpdateFromDate`. Lines that passed the current time by hand can go; a value named in `columns` is still kept.
- `readSql` binds a bucket or row key in the form its column stores. A key whose schema stores something else, such as a room kept as a letter, found no rows before, without an error.
- the spans of a query name the database of `DATABASE_URL`. They said `postgres` for every database.

## 0.66.0 - 2026-12-22

### Changed

- A conditional upsert's trace span ends in `.upsert` or `.upsertMany`, as an unconditional one's does.

### Fixed

- `invalidateOnCommit` and a declaration's `record()` reach every process outside a transaction too. Before, they refreshed only the process that wrote, so a browser on another process kept showing the old data. Keys recorded with `{ publication: "local" }` still stay in their process.

### Breaking

- `postgresChanges` no longer takes `listenerClient`. It listens through `client`, so give that pool at least two connections and point it at PostgreSQL directly or through a session-mode pooler.
- `updateColumns` of `upsert` and `upsertMany` takes column names only. The modes `add` and `keepOnNull` are gone. Write a counter that adds on conflict as a native `insert … on conflict do update` statement and announce the rows with `changes` from `@shivaedev/sql/changes.ts`.
- A repository's `upsert` with `updateWhere` returns an `Option` of `{ row, inserted }` in place of the tagged `Inserted`, `Updated` or `Unchanged` result, as `insertOrIgnore` does. Replace `result._tag === "Updated"` with `Option.isSome(result) && !result.value.inserted`, and `result._tag === "Unchanged"` with `Option.isNone(result)`.
- `upsertMany` with `updateWhere` returns only the rows it wrote and no result for an unchanged row. It sends one statement for up to 1,000 rows, so a batch that would write the same row twice fails with `SqlError`; remove duplicates before the call.
- `UpsertResult` is gone. Import `UpsertFilter` from `@shivaedev/sql/UpsertFilter.ts` in place of `@shivaedev/sql/conditionalUpsert.ts`.
- `int4Array` from `@shivaedev/sql/int4Array.ts` is gone. Use the array schema itself for an `int4[]` column, in every variant: `values: Schema.Array(Schema.Int)`. Empty lists work too.
- The type `RepositoryFilter` from `@shivaedev/sql/repositoryFilter.ts` is gone. Use `FindManyFilter` from the same module.

## 0.65.0 - 2026-12-22

### Breaking

- `aggregate` counts and takes `min` and `max`. `sum`, `avg`, `boolOr` and `boolAnd` are gone. Write a sum, an average or a boolean aggregate as native SQL with `SqlSchema`, for example `sum(amount)::text` decoded with `Schema.BigDecimalFromString`.
- A `tupleIn` in the `where` of `latestPerGroup` still filters the rows but no longer pins the groups, so the query ranks all matching rows. Pin each `partitionBy` field with equality, `null` or an `in` list to stop after `limit` rows per group.
- `tupleIn`, `latestPerGroup` and `deleteBatched` run on PostgreSQL only. Their fallbacks for other databases are gone.
- `BatchedDeleteUnavailable` no longer has a `reason`. It always means that `deleteBatched` was called inside a transaction.

## 0.64.0 - 2026-12-22

### Added

- `PostgresServices` in `postgresLayer.ts` names the services that `postgresLayer` provides.

## 0.63.2 - 2026-12-21

### Changed

- Update `@shivaedev/errors` from 0.21.1 to 0.22.0.

## 0.63.1 - 2026-12-13

### Changed

- Update `@shivaedev/errors` from 0.21.0 to 0.21.1.

## 0.63.0 - 2026-12-09

### Changed

- the PostgreSQL change listener reconnects on `backoff` from one second up to ten seconds, where it used to wait one second each time.

### Breaking

- `PostgresChangesOptions` no longer takes `retryDelay`. Remove the option; the listener now reconnects on the shared `backoff`.

## 0.62.1 - 2026-12-08

### Changed

- Update `@shivaedev/changes` from 0.14.4 to 0.15.0.
- Update `@shivaedev/service` from 0.9.3 to 0.10.0.

## 0.62.0 - 2026-12-08

### Breaking

- `postgresLayer`'s options no longer take `connectRetrySchedule` or `acquireTimeout`. Delete them; the pool does not retry a refused connection, and a checkout has no acquisition deadline, as native `PgPool` does without them.
- `postgresLayer`'s options and `SqlNameTransforms` no longer take `transformJson`. Delete it; a `postgresLayer` client renames columns only, also with name transforms of its own, so the keys inside a `json` or `jsonb` value and a `sql.json(...)` fragment are stored and read back as written. `clientOptions` still sets native PgClient's `transformJson: false`, so `PgClient.layer(clientOptions(...))` keeps those keys too.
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

## 0.61.0 - 2026-12-07

### Added

- Repository inserts and complete updates may leave out fields that the model variant generates. `Model.DateTimeInsertFromDate` and `Model.DateTimeUpdateFromDate` are filled from the fiber's `Clock` by the variant's native constructor on `insert`, `insertVoid` and `insertMany`, and `Model.DateTimeUpdateFromDate` is filled on `update`. Before this, an insert without them failed with `SchemaError: Missing key`. A value the caller passes is kept. Column-limited updates still write only the columns they name and leave `updatedAt` unchanged; use a complete `update` to set it from the clock.
- `upsert` fills `Model.DateTimeInsertFromDate` and `Model.DateTimeUpdateFromDate` from the fiber's `Clock` when it inserts, like `insert`. When it hits the conflict it writes only its `updateColumns`, so it sets `updatedAt` from the clock only when `updateColumns` lists `updatedAt`, and it keeps the stored `createdAt`.
- `sqlScript(text)` from `@shivaedev/sql/sqlScript.ts` runs SQL text that holds several statements as one migration step. Effect's PostgreSQL driver refuses multiple statements in one query, so `sqlScript` sends the text as a single `DO` block that `EXECUTE`s it on the migration's transaction connection. The statements apply together or not at all.
- `loadMigrationsIn` names the files that share an id when it fails with `MigrationError` (`kind: "Duplicates"`), where Effect's Migrator names only the id.

## 0.60.1 - 2026-12-07

### Fixed

- A client built with `clientOptions` no longer renames the keys inside `json` and `jsonb` values. Before, a stored `{ "item:cooked_fish": 1 }` read back as `{ "item:cookedFish": 1 }`, and a `sql.json(...)` fragment was written with its keys renamed. `clientOptions` now sets native `transformJson: false`, and `postgresLayer` passes `transformJson` to the client the way Effect's `PgClient` does. No migration is needed for `json` or `jsonb` model columns, because their values were always written as given. Rows written through `sql.json(...)` keep the snake_case keys they were stored with, so an app that read those keys back in camelCase should pass `transformJson: true`.

## 0.60.0 - 2026-12-07

### Fixed

- The previous release did not reach npm, so this release publishes its changes.

### Breaking

- A missing or malformed `COLUMN_ENCRYPTION_KEY` now dies with `ColumnKeyError` instead of failing with it. The `ColumnKey` service's loading Effect no longer has an error type, and `makeRepository`, `makeOrderedChildren` and `RepositoryBuild` of a model with an encrypted field drop `ColumnKeyError` from their error channel, so an operation that builds such a repository as it runs no longer carries it and `shivaedev-build generate` no longer refuses it for failing with a class that is not a Schema error. Sealing or opening an encrypted field without a valid key also dies with `ColumnKeyError` instead of failing with a `SchemaError`. A host whose models declare an encrypted field still refuses to start without the key, now with the defect. Delete any `Effect.orDie`, `catchTag("ColumnKeyError", ...)` or `ColumnKeyError` in a declared error type around a repository build; code that observed the error, such as a startup test, reads it as a defect with `Effect.catchDefect` and `instanceof ColumnKeyError`. A custom `ColumnKey` layer provides an `Effect<Aead.Key<ColumnKeyAlgorithm>>` that dies rather than fails.

## 0.59.1 - 2026-12-07

### Changed

- spans outside a service use the `Sql.` prefix; the `WorkerRelease` service keeps naming its operations after itself. Update dashboards and alerts that match these names:
  - `EffectSql.advisoryXactLock` → `Sql.advisoryXactLock`
  - `EffectSql.assertPostgresMigrations` → `Sql.assertPostgresMigrations`
  - `EffectSql.coordinateWorkerRelease` → `Sql.coordinateWorkerRelease`
  - `EffectSql.makeWorkerRelease` → `Sql.makeWorkerRelease`
  - `EffectSql.migratePostgres` → `Sql.migratePostgres`
  - `EffectSql.pendingPostgresMigrations` → `Sql.pendingPostgresMigrations`
  - `EffectSql.readPostgresRelease` → `Sql.readPostgresRelease`
  - `EffectSql.releaseWorkers` → `Sql.releaseWorkers`
  - `PostgresChanges.listenForChanges` → `Sql.listenForChanges`
  - `PostgresChanges.notify` → `Sql.notify`
  - `PostgresChanges.publish` → `Sql.publish`
  - `Transact.transact` → `Sql.transact`
  - `Transact.invalidateOnCommit` → `Sql.invalidateOnCommit`
- the per-value helpers `PostgresChanges.encodeKeys`, `Sql.compositeRecordKey` and `WorkerRelease.registerClock` no longer open spans; their work appears under the calling operation's span.

## 0.59.0 - 2026-12-07

### Breaking

- Building a repository whose model and options disagree now dies with `BucketRegistrationError`, `ServerOnlyKeyError`, `EncryptedKeyError` or `OwnerFieldError` instead of failing with them, so `makeRepository` and `makeOrderedChildren` keep them out of the error channel. An operation that builds a repository as it runs no longer carries them, and `shivaedev-build generate` no longer refuses it for failing with classes that are not Schema errors. The `RepositoryBuildError` type is removed. Delete any wrapper that turned these errors into defects, such as an `Effect.orDie` or a `catchTag` around a repository build; a test that observed one of them reads it as a defect, for example with `Effect.catchDefect` and `instanceof BucketRegistrationError`. A model with an encrypted field still fails with typed `ColumnKeyError` when its column key is missing or malformed.

## 0.58.0 - 2026-12-07

### Added

- `postgresLayer` options accept native `PgPool`'s `connectRetrySchedule` and `acquireTimeout`, so a pool can wait for a database that is still starting instead of failing the first checkout. The host's database `config` passes them through.

### Changed

- the change publisher sends a commit's `pg_notify` payloads as one batch before the commit instead of one round trip per payload. A `SqlClient` given to `postgresChanges` must therefore return native statements from its template tag, as `SqlClient.batch` requires.

### Fixed

- `sql.batch` on the PostgreSQL client from `postgresLayer` now sends its statements in one round trip and, outside `withTransaction`, runs them as one transaction. It previously ran each statement as its own round trip and autocommit transaction, so a failing statement left the earlier ones committed.

## 0.57.0 - 2026-12-06

### Added

- `PgClient.queryTextValues` reads rows as PostgreSQL's text output, and inside a transaction it runs on the transaction's connection.

## 0.56.0 - 2026-11-22

### Added

- `WorkerRelease` gains `awaitRegistration()`, which completes once a first worker control has registered.
- when its first check after a worker registers finds another release, or none, recorded, worker release coordination logs `Workers wait for database release <release> to be recorded` once at warning level, annotated with `recordedRelease`. A host given a release that its migration step never recorded, such as one in `"check"` mode, no longer holds its workers back without a word.

### Changed

- `coordinateWorkerRelease` claims a process row only after a worker control registers, claiming at once when the first one does, and writes heartbeats and removes the row only while it holds one. A process without workers, such as a web host given a release, never holds back another release's takeover.

## 0.55.0 - 2026-11-21

### Added

- `encrypted(schema)` from `@shivaedev/sql/encrypted.ts` is a model field for a PostgreSQL `bytea` column that the repository seals with XChaCha20-Poly1305 from Effect's `Aead` before it reaches the database. It reads back as a `Redacted`, has no JSON variant and refuses every encode of its select variant, like `serverOnly`. The column holds a version byte, a random 24-byte nonce and the sealed bytes; a value sealed under another key fails to read with `SchemaError`. Filters leave the field out, and building a repository fails with the new `EncryptedKeyError` when it is the ID column, a bucket, a tuple bucket column or a conflict column, and with `OwnerFieldError` when it is the owner field.
- `ColumnKey` from `@shivaedev/sql/ColumnKey.ts` holds the key that seals encrypted fields. `ColumnKey.fromConfig` reads `COLUMN_ENCRYPTION_KEY`, 32 bytes in base64, once. `makeRepository` loads it while it builds the repository of a model with an encrypted field, so that build also requires `ColumnKey` and fails with `ColumnKeyError`, naming the config value and never its text, when the key is missing or malformed. Repositories of other models keep their types and never read the key.

### Fixed

- `collectRepositoryModels` keys owned models by model and table, so one model with repositories over two tables reports both tables instead of only the last one built.

## 0.54.0 - 2026-11-21

### Added

- `owner(schema)` from `@shivaedev/sql/owner.ts` marks the one model field that holds the owning person's user id, as an annotation that combines with `bucket`. Building a repository fails with `OwnerFieldError`, naming the table and the fields, when a model marks two owner fields or a server-only owner field.
- `makeRepository` and `makeOrderedChildren` report their table, model and owner field with its column, named as the client's SQL name transform stores them, through `RepositoryModels`, whose new `owned` reads back the owned models. The `collectRepositoryModels` Layer collects them once per model, inside a host or in a story outside one.

### Breaking

- import from `@shivaedev/sql/makePostgresClient.ts` instead of `@shivaedev/sql/adapters/makePostgresClient.ts`, which moved out of `adapters/`.
- import from `@shivaedev/sql/storageSchema.ts` instead of `@shivaedev/sql/adapters/storageSchema.ts`, which moved out of `adapters/`.
- `RepositoryModels.declare` receives `{ model, table, owner }` in place of a struct of the model's fields, and the service gains `owned`. An application that provides `RepositoryModels` itself reads the fields from `model.fields` and supplies `owned`, such as `Effect.succeed([])`.
- `RepositoryBuildError` adds `OwnerFieldError`; code that handles each repository build failure by tag handles it too.

## 0.53.0 - 2026-11-20

### Added

- A repository's `delete` and `latestPerGroup` take every filter its reads take: `{ not: null }`, the range bounds `gt`, `gte`, `lt` and `lte`, and `like`. `delete({ archivedAt: { not: null } })` removes the rows that hold a value and keeps those without one.
- `latestPerGroup` reads a partition field filtered by `{ not: null }`, a range or a pattern through its ranked query instead of failing with `SchemaError`.

### Changed

- When the `migrations` folder cannot be read, the `MigrationError` message names the folder it looked for and asks for the folder that contains `migrations`.

### Breaking

- `migrationsFromDirectory` from `@shivaedev/sql/migrationsFromDirectory.ts` is now `loadMigrationsIn` from `@shivaedev/sql/loadMigrationsIn.ts`, so a call written when the argument was the application root no longer compiles. It takes the folder that contains `migrations`, the same argument as `migrationsIn` from `@shivaedev/server`. Replace `migrationsFromDirectory(applicationRoot)`, which read `src/server/migrations`, with `loadMigrationsIn(path.join(applicationRoot, "src/server"))`, or call `loadMigrationsIn(import.meta.dirname)` from a module beside the `migrations` folder.
- A repository's `delete` and `deleteBatched` refuse a filter without a defined entry. Before, `delete({})` or `delete({ ownerId: maybeOwner })` with an undefined owner removed every row of the table; now TypeScript refuses `{}` and a filter whose every entry may be `undefined`, and at run time such a filter fails with `SchemaError` and removes nothing. To delete every row on purpose, pass `allRows` from `@shivaedev/sql/allRows.ts`: `delete(allRows)` or `deleteBatched({ ...limits, where: allRows })`.
- The `RepositoryListFilter` type is gone, because no repository method takes it any more. Use `FindManyFilter` from `@shivaedev/sql/repositoryFilter.ts`.

## 0.52.0 - 2026-11-20

### Breaking

- `migrationsFromDirectory(directory)` reads the `migrations` folder in `directory` instead of `src/server/migrations` under an application root, so it works from any registration's own directory. Pass the directory that holds the folder: replace `migrationsFromDirectory(process.cwd())` with `migrationsFromDirectory(import.meta.dirname)` in a file in `src/server/`, or with `migrationsFromDirectory(path.join(root, "src/server"))`. A directory without a `migrations` folder still fails the run with `MigrationError` (`kind: "Failed"`).
- `migration.ts` exports `MIGRATIONS_FOLDER` (`"migrations"`), the folder name discovery appends, in place of `MIGRATIONS_DIRECTORY` (`"src/server/migrations"`). Replace `MIGRATIONS_DIRECTORY` with `MIGRATIONS_FOLDER` joined to the directory that holds the folder, such as `` `src/server/${MIGRATIONS_FOLDER}` ``.

## 0.51.0 - 2026-11-20

### Added

- `makeOrderedChildren` takes the same defaults as `makeRepository`: `idColumn` defaults to `"id"` when the model has an `id` field (a model without one must still name it), and `spanPrefix` defaults to the table name, so its spans read `days.append`, `days.move` and `days.reorder`.
- `makeOrderedChildren` locks the parent row by its `id` column when `parentIdColumn` is left out.
- `serverOnly(schema)` from `@shivaedev/sql/serverOnly.ts` declares a model field that never leaves the server, such as a password hash or a provider refresh token. It returns the native `Model.Field` whose insert and update variants are `Schema.RedactedFromValue(schema)` and whose select variant is `Schema.RedactedFromValue(schema, { disallowEncode: true })`, with no JSON variants. The column holds the plain value, handlers receive a `Redacted` that prints `<redacted>` in logs and defects, and encoding the stored row for RPC fails with a defect that names the field's path and not its value. Equality, `in` and `deleteBatched` filters on such a field encode the `Redacted` value with its write schema.
- `ServerOnlyKeyError` from `@shivaedev/sql/repositoryCollection.ts`. Building a repository fails with it when a server-only field is the ID column, a bucket or a tuple bucket column, because those values are announced as change keys.
- `makeRepository`'s `idColumn` defaults to `"id"` when the model has an `id` field, so `findById` takes the row's id; a model without an `id` field must still name its `idColumn`, or the call does not compile.
- `makeRepository`'s `spanPrefix` defaults to the table name, so a repository on `bookmarks` traces `bookmarks.insert` and `bookmarks.findById`. Pass `spanPrefix` to keep an existing span name.

### Changed

- Require Effect 4.1.4 and its matching platform packages.
- closing a `postgresLayer` pool no longer waits for PostgreSQL to acknowledge each disconnect. Effect 4.1.4's PostgreSQL client destroys a connection's socket once its `Terminate` has flushed, so a half-open peer cannot hold shutdown.

### Breaking

- `makeRepository` can fail with `ServerOnlyKeyError` besides `BucketRegistrationError`. Add it to any error type you wrote out for a repository's construction, or use the new `RepositoryBuildError` union from the same module, such as `Effect.Effect<..., RepositoryBuildError, SqlClient.SqlClient>`.
- `makeRepository` takes its table name from its `collection` and no longer accepts `tableName` beside it; passing both is a compile error. Migrate by deleting `tableName` from every `makeRepository` call that passes a `collection`: `makeRepository(StoredItem, { collection: keys, idColumn: "id", spanPrefix: "Bookmarks", tableName: "bookmarks" })` becomes `makeRepository(StoredItem, { collection: keys, spanPrefix: "Bookmarks" })`, or `makeRepository(StoredItem, { collection: keys })` with the defaults below. A repository without a collection still names its table with `tableName`. An app whose collection name differed from its table name could not build that repository before (it failed with `BucketRegistrationError`); rename the collection to the table's name, which also renames the change keys its live queries listen on.
- `BucketRegistrationError` no longer reports a collection name that differs from the table name, since the collection now names the table. Its message for a bucket model without a collection says to pass the collection in place of `tableName`.
- `RepositoryOptions` takes the model as its first type parameter, `RepositoryOptions<TModel, TId>`, and is a union of the collection form and the `tableName` form.

## 0.50.0 - 2026-11-19

### Added

- `RepositoryModels` from `@shivaedev/sql/RepositoryModels.ts`; `makeRepository` and `makeOrderedChildren` declare their model through it while they are built, and its default does nothing.

### Fixed

- `BucketRegistrationError` now says what to change. When the collection name differs from `tableName`, it prints both names and says the collection name must equal the table name; it names the collection a repository without one needs, and it prints both bucket field lists when they differ.

### Breaking

- a `readSql` read whose interpolated keys are all single-column keys straight from their collection, bucket keys or numeric-id row keys, no longer carries `MultiColumnKeyParameter` in its error type, so a contract module query can use it without `Effect.die`. Migrate by removing any `Effect.catchTag("MultiColumnKeyParameter", ...)` or `Effect.die` handler on such a read; the compiler now rejects the `catchTag`. Reads that interpolate a key typed as a plain `Key`, `BucketKey` or `ItemKey`, including a string-id row key, keep the error.

## 0.49.0 - 2026-11-18

### Added

- The command publisher of `postgresChanges` sends a command's sync token through NOTIFY on the change channel behind the command's keys, and every listening host passes each token to its `synced` function in channel order.

### Fixed

- `delete` given an `in` list with another key beside it, such as `{ id: { in: [1, 2], gt: 1 } }` built outside an object literal, fails with `SchemaError` and removes nothing instead of removing every listed row.
- A conditional upsert's `updateWhere` fails with `SchemaError` when a key stands beside `excluded`, such as `{ updatedAt: { excluded: "updatedAt", gte: since } }`, instead of comparing only for equality with the incoming value.
- TypeScript refuses a filter object that mixes an `in` list, `not: null` and range or pattern operators on one field; mixes of a range or pattern with `in` or `not` compiled before and failed only at run time.

### Breaking

- `postgresChanges` requires a `synced` option. Pass the `synced` function of the live server whose `resync` you already pass: `postgresChanges({ channel, client, resync: live.resync, synced: live.synced })`. Direct users of `listenForChanges` provide `PostgresChangeSync` from `@shivaedev/sql/PostgresChangeSync.ts`. Hosts built with `appDatabase` or `appHost` need no change.
- A repository filter that puts another key beside an `in` list no longer compiles and fails with `SchemaError` at run time. `{ note: { in: ["paid"], not: null } }` compiled and read the listed rows; remove `not: null`, because a list match already leaves out the rows that hold null.

## 0.48.0 - 2026-11-18

### Added

- `json(schema)` from `@shivaedev/sql/json.ts` is the storage codec for a PostgreSQL `json` column, beside `jsonb`. It binds native `PgTypes.json` parameters and treats the value schema, invalid data and null as `jsonb` does. An object's keys read back in the order they were written, where `jsonb` returns them reordered. It keeps key order, not bytes: the value passes through `JSON.stringify` and `JSON.parse`, JavaScript puts integer-like keys first, a `Schema.Struct` value schema writes keys in schema order, and an equality filter on a `json` field fails with `SqlError` because PostgreSQL has no `json` equality operator. Store the serialized text in a `text` column for exact bytes.
- `findMany`, `count`, `select` and `aggregate` filters take `{ not: null }` on a field whose type admits null and match the rows that hold a value, as SQL `IS NOT NULL`: `findMany({ where: { finishedAt: { not: null } } })`. The types refuse it on a field that cannot be null, and such a filter fails with `SchemaError` at run time. A JSONB field whose schema accepts `{ not: null }` still compares it as a JSON value, `delete` and `latestPerGroup` keep their equality and list filters, and a live read filtered this way listens on the table.

## 0.47.0 - 2026-11-11

### Added

- `transact` accepts no options: `transact(effect)` and `effect.pipe(transact())` keep a `SqlError` from the body or the `COMMIT` in the error channel unchanged. Pass `transact({ onSqlError })` only to map it, for example with `mapSqlError`.
- `readSql` from `@shivaedev/sql/readSql.ts` is a tagged template for raw SQL reads such as joins. Interpolate a `collection()` bucket or row key where its value goes, as in `where b.shelf = ${books.bucket.shelf(shelf)}`: `readSql` binds the key's value as the parameter and records the key, as an inferred key, before it sends the statement, so a live query that declares no keys reruns only for writes in that bucket or to that row. Other interpolations behave as in `sql`. A read through `sql` still records nothing. A tuple bucket key or a composite row key spans several columns, so `readSql` refuses it: the call does not compile, and a key typed as a plain `Key` fails with `MultiColumnKeyParameter` before anything is recorded or sent.
- `findById`, `findOne`, `findMany`, `select`, `count`, `aggregate` and `latestPerGroup` record, as inferred keys, the key their filter pins before they send their statement: each row when every id column is pinned by equality or `in`, otherwise a pinned `bucket` column's keys, otherwise the table.
- A repository read whose filter pins every column of a tuple bucket by equality or `in` records that tuple's keys, one per combination of pinned values, so a live query of alice's entries for day 1 that declares no `reads` reruns only for writes to alice's day 1. A tuple wins over a single-column bucket on one of its columns; a filter that pins a tuple only in part falls back to a single-column bucket it pins, else the table.
- An `in` list that holds `null` pins no column, so a read that also matches rows without a value, such as `latestPerGroup` over `day: { in: [1, null] }`, listens on a broader bucket that hears writes to them. A bucket pinned to more than 1,000 keys is skipped for the next bucket that covers the read, else the table.
- Repository writes announce tuple buckets from the row's old and new stored values: an insert its new tuple, a delete its old one, an update both when any column changed, and no key for a tuple with an absent value.
- `makeRepository` refuses a collection whose tuple names a column the model lacks or one that cannot decode to a string, number or absent value; `BucketRegistrationError` names them in `invalidTupleColumns`.

## 0.46.4 - 2026-11-08

### Changed

- Update `@shivaedev/service` from 0.8.2 to 0.9.0.

## 0.46.3 - 2026-11-07

### Fixed

- Gate `applyPostgresSettings` on Railway's nonempty `RAILWAY_REPLICA_ID` and the native PostgreSQL client's destination. Always exclude development port 55432, including URL query-parameter addresses, even when every Railway variable is present. Service variables from `railway run` alone do not enable settings.

## 0.46.2 - 2026-11-07

### Changed

- Update `@shivaedev/service` from 0.8.1 to 0.8.2.

## 0.46.1 - 2026-11-07

### Changed

- Update `@shivaedev/changes` from 0.11.0 to 0.11.1.
- Update `@shivaedev/service` from 0.8.0 to 0.8.1.

## 0.46.0 - 2026-11-07

### Fixed

- Keep PostgreSQL change listeners connected past the query pool's connection lifetime so live subscriptions receive committed changes without periodic Resync. Reconnect and resynchronize when the listener connection is lost.

### Breaking

- Remove `connectionTTL` from `PostgresChangesOptions`. Remove that option from direct `postgresChanges` calls; keep `connectionTTL` on `postgresLayer` or the server database config to recycle query connections.

## 0.45.0 - 2026-11-06

### Breaking

- Drop calls and imports of the removed `applyLowMemoryPostgres`. Move desired server values into the host's required `postgresSettings` declaration, typed by `PostgresSettings` from `@shivaedev/sql/postgresSettings.ts`.

## 0.44.0 - 2026-11-06

### Breaking

- Import `MIGRATIONS_DIRECTORY` and `MIGRATION_FILE_PATTERN` from `@shivaedev/sql/migration.ts` instead of `@shivaedev/sql/migrationConvention.ts`.

## 0.43.0 - 2026-11-05

### Breaking

- Import `WorkerRelease` from `@shivaedev/sql/worker-release/service.ts`. Its Layer owns the release gate and exposes traced `register` and `setActive` operations. Import the owned-state helpers from `worker-release/initialize.ts`, `worker-release/register.ts` and `worker-release/setActive.ts` when using them directly; keep `initializeWorkerRelease` and `registerWorkerRelease`, and rename the activation helper import from `setWorkerReleaseActive` to `setActive`. Prefer `WorkerRelease.layer` over constructing state directly; initializer state now holds a native `lock` semaphore and registered Effects.
- Run `makeWorkerRelease()` in a scope. It builds the gate through `WorkerRelease.layer` and keeps its `{ service, setActive }` result.
- Direct callers of `listenForChanges` pass only channel and timing settings and provide `SqlClient`, `Reactivity`, `PostgresChangeListener` and `PostgresChangeResync` in the environment. `postgresChanges(options)` supplies these dependencies internally and keeps its existing single-Layer API.

## 0.42.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together. Read migration folders with `MigratorFileSystem.fromFileSystem` from `effect/sql/MigratorFileSystem`; `migrationsFromDirectory` is unchanged.

## 0.41.0 - 2026-11-05

### Added

- `defineRepository` exposes a repository and its domain operations through one native Effect service and Layer, shared by services that declare it in `requires`. Initialization retains its typed errors, dependencies and Layer-owned scope; repository operations retain caller transactions.

### Breaking

- The worker scheduling port is `WorkerReleaseClock` from `@shivaedev/sql/WorkerReleaseClock.ts`. Replace imports and uses of `WorkerReleaseTesting`; use `hostTime` from test-kits for controlled story time.

## 0.40.0 - 2026-11-04

### Added

- `keysetPage` builds native statement fragments without requiring a `SqlClient` service; its read callback retains its own service requirements.

## 0.39.0 - 2026-11-04

### Added

- Repositories expose `findOne` with model-derived filters, ordering and projections, returning `Option` for a matching decoded row.
- `compositeRecordKey` encodes decoded model key fields into the record key published by repository writes, including `NumberFromString` and bigint keys.

### Changed

- Require Effect 4.0.7 and its matching companion packages. A PostgreSQL connection the server terminates now fails with the server's error, such as `terminating connection due to administrator command`, instead of a generic `Connection closed`, following `@effect/sql-pg` 4.0.7.

## 0.38.0 - 2026-11-04

### Added

- Models can declare struct-valued groups stored as prefixed flat columns and select or replace a group through repositories.
- Ordered child helpers append, move and reorder under a PostgreSQL parent lock without incrementing sibling versions.
- Versioned repository updates can choose columns while retaining optimistic concurrency checks.
- `backfillPostgres` processes bounded batches in separate commit-bound transactions, saving application-owned progress with each batch so interrupted runs can resume outside the numbered migration ledger.

### Breaking

- Import `makeWorkerRelease` from `@shivaedev/sql/makeWorkerRelease.ts` instead of `@shivaedev/sql/WorkerRelease.ts`. `WorkerRelease` stays in its existing module; worker registration and release coordination behave the same.

## 0.37.0 - 2026-11-04

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.36.1 - 2026-11-04

### Fixed

- Document the Quality check and the supported `transact` repair for repository writes inside native transactions.

## 0.36.0 - 2026-11-03

### Added

- Add the scoped `WorkerReleaseTesting` hook for host stories to control lease time and await release checks.

## 0.35.0 - 2026-11-03

### Breaking

- Move `withChangeCoverage`, `expectPublished`, `UnannouncedWrites`, `PublishedKeysMismatch` and `ChangeCoverage` from `@shivaedev/sql/testing.ts` to `@shivaedev/test-kits/sql/testing.ts`. Add test-kits as a development dependency.
- Low-level SQL helpers read `SqlClient` from Effect's environment. Remove the explicit client argument from `aggregateColumn`, `makeInsertMany`, `makeCompositeCrud`, `makeConditionalUpsert`, `makeConflictWrites`, `makeInsertFromSelect`, `latestPerGroup`, `makeAggregate`, `makeConflictClause`, `makeQueryClauses`, `makeFilter`, `makeQueries`, `repositoryWrites`, `upsertReturning`, `makeVersionedWrites` and `versionedStatements`, and yield their returned Effects to construct the helper. For example, replace `makeFilter(model, sql)` with `yield* makeFilter(model)` inside an Effect with `SqlClient` provided. Constructed repository operations retain their client.
- Remove the client argument from `repositoryChanges`, `pinnedGroups` and `tuplePredicate`, and provide `SqlClient` in the environment when running their Effects. `makeRepository` and its returned operations keep their existing signatures and behavior.

## 0.34.0 - 2026-11-03

### Added

- The `postgresChanges` binding implements `CommandPublication` with PostgreSQL publication and recovery through local resynchronization and a Resync broadcast.
- `keysetPage` supplies native SQL seek and ordering fragments, validates positive integer page sizes, and returns rows with an optional continuation from one row of lookahead. Callers supply a unique tie-breaker, predicates, result decoding and cursor values, including exact PostgreSQL timestamp text for microsecond continuation.
- `sql`'s `postgresLayer` provides its own Reactivity service alongside `PgPool`, `PgClient` and `SqlClient`.
- Declare raw SQL writers' table, record and bucket keys once with `changes(covers)` from `@shivaedev/sql/changes.ts`. Record the declaration with `record()` and pass it directly to `withChangeCoverage` to check announcements against PostgreSQL writes.
- Keep a recording local with the typed `{ publication: "local" }` option on `record()` or `invalidateOnCommit`. Local readers refresh after commit without cross-process publication; rollback discards the recording. Shared recordings in the same transaction still publish.
- `deleteGroupsBatched` selects an ordered prefix of whole groups within per-batch and total row budgets, then deletes each batch in an independent transaction. Group selection and deletion use native Effects and SQL; repository deletes publish item and bucket refreshes after commit. A failed batch rolls back its deletes and announcements while preserving earlier batches.

### Fixed

- Omit database causes from PostgreSQL change listener outage warnings and reconnect debug logs while preserving reconnection and live-stream resynchronization.
- Reject a migration ID recorded under a different name with a typed `BadState` migration error before running new migrations, schema components or release publication, matching readiness's ID and name checks.
- Match partial unique indexes in conflict writes under PostgreSQL generic plans as well as the default plan mode. Encoded conflict-target predicates use PostgreSQL-quoted constants, with one preliminary quoting query per write; full-index targets and bound write values are unchanged.
- PostgreSQL retention purges refresh item and authorized bucket query results after each committed batch without requiring collection-wide read permission. Batches remain bounded and commit independently, with constant-size refresh hints.
- Repository writes from workers refresh matching session-scoped queries over the application's change channel. Every subscriber rechecks its own read policy before receiving hints or results, including rerun-and-compare queries. Client caches retain their registry isolation.
- Refresh matching subscribers when `invalidateOnCommit` receives typed collection keys. List, item and bucket keys use the shared invalidation encoding before commit buffering; arrays may mix typed and raw Reactivity keys, and record-form invalidations retain their behavior.

### Breaking

- Replace `CommandRecovery` from `@shivaedev/sql/internal/CommandRecovery.ts` with `CommandPublication` from `@shivaedev/changes/commandPublication.ts`: yield the port and run its `recover` Effect. Custom providers now supply `{ publish, recover }`; both operations fail with `CommandPublicationError`, so consumers must handle recovery failures. `postgresChanges` provides both operations.
- Import `MigrationStartedAt` from `@shivaedev/sql/MigrationStartedAt.ts` instead of `@shivaedev/sql/internal/MigrationStartedAt.ts`. Its service identifier is now `@shivaedev/sql/MigrationStartedAt`; provide the exported reference.
- Import `migrationLock` from `@shivaedev/sql/migrationLock.ts` instead of `@shivaedev/sql/internal/migrationLock.ts`. The SQL `internal` import paths are removed without aliases.

## 0.33.0 - 2026-11-02

### Added

- Repository `upsert` and `upsertMany` accept per-field `add` and `keepOnNull` modes in `updateColumns`, including conditional upserts. Counter additions run atomically in SQL, while null incoming values can preserve stored values; record and bucket changes still publish after commit.
- `inValues(column, values)` supplies a native SQL predicate that matches nothing for an empty list, including qualified columns in `SqlSchema` queries.
- `int8(field)` and `int4Array(field)` preserve field schemas while encoding native PostgreSQL storage parameters for bigint values and integer arrays, including empty arrays.

## 0.32.0 - 2026-11-02

### Added

- `@shivaedev/changes/keys.ts` exports `isBucketSchema` to check whether a schema decodes to string or number keys, including nullable and optional model fields. `declaredBuckets` includes this check as `supported`.

### Fixed

- Exceptions in change observers are logged without stopping sink delivery or changing transaction outcomes, including SQL change observations.
- Match SQL NULL for null equality filters on JSONB fields in reads, counts and deletes. Values accepted by the column schema compare through its codec before filter operators are considered, including JSON objects with `gt` or `in` keys.
- Fail the scope coordinating a worker release with the original cause when heartbeat or ownership polling retries are exhausted, and stop registered jobs workers before removing the release lease. Application-host workers can no longer keep fetching after their release coordinator fails.
- Publish a release only after every component succeeds, and reject marker writes from invocations older than the recorded one. `recordedAt` identifies the invocation's PostgreSQL start time; a new invocation can still deploy an earlier release label.
- Allow interrupted transactions to stop waiting for a pooled connection while preserving announcements for commits that land during interruption.

### Breaking

- Transactions inside `batch` now publish at their outermost transaction's commit, honoring the scoped `CommittedSink`, instead of waiting for the batch to end. Use an enclosing transaction when writes and their changes must commit together, or coalesce in the sink when independent transactions need grouped delivery. Nontransactional batch changes still wait for the batch to end, and rolled-back transactions publish nothing.
- SQL repository registration rejects annotated bucket fields whose decoded schemas cannot be represented by change keys, with `BucketRegistrationError.invalidFields` naming the rejected fields. Use string or number schemas, optionally nullable or optional, for bucket values. Codecs such as `Schema.NumberFromString` remain supported. Replace opaque declarations with an explicit string or number schema and refinements. When constructing `BucketRegistrationError` directly, supply `invalidFields` (an empty array for field-name mismatches).
- Migration runners with schema components or a release now hold a session advisory lock through components and release publication. Allocate at least two pool connections for an active runner plus capacity for waiting runners and other work, and migrate transaction-pooled connections to direct connections or session pooling. Components continue to run outside the ledger transaction. Runs with only numbered migrations retain their transaction lock and one-connection pool support.
- Direct callers of `postgresRelease(...).apply` must handle `SchemaError` alongside `SqlError` because the component now decodes its PostgreSQL clock row.

## 0.31.0 - 2026-11-01

### Added

- Apply an opt-in low-memory PostgreSQL preset with an explicit per-app point-in-time recovery choice.
- Trim PostgreSQL's clean filesystem cache without privileges through the server's Effect process boundary.

## 0.30.0 - 2026-11-01

### Added

- Repositories offer PostgreSQL `deleteBatched` retention purges with independently committed batches, a pause and row cap, one table change hint per batch, and a run lock that skips overlapping purges of the same table.
- Select `columns` in unversioned repository `update` and `updateVoid` calls to change only those fields by primary key without reading the row first, while publishing committed record and bucket changes.
- Encode PostgreSQL `jsonb` columns and decode their nested values with the `jsonb` schema helper.

### Fixed

- Accept read-back values for native overrideable model fields in repository update inputs, including `Model.DateTimeUpdateFromDate`, so selected rows can be passed back unchanged.

## 0.29.0 - 2026-10-31

### Added

- `expectPublished` accepts a function of the successful write result, so generated-id inserts can assert their own record keys.

### Breaking

- Bucket-bearing repositories require their contract collection in `makeRepository`'s `collection` option. Pass the collection already used by query read keys; its name must equal `tableName` and its bucket fields must match the model's `bucket` annotations. Registration fails with the typed `BucketRegistrationError` when declarations disagree or the collection is missing. Handle this new registration error when constructing repositories.

## 0.28.0 - 2026-10-31

### Added

- Expose native PostgreSQL `connectionTTL`, `idleTimeout` and `minConnections` through the SQL layer and application host, and `idleTimeoutMillis` and `maxLifetimeSeconds` through the jobs layer.

### Fixed

- Application and jobs pools recycle connections after ten minutes and close idle connections after one minute by default, returning backend memory after heavy queries. Application change listeners renew their reserved connection and resynchronize subscribers across renewal.
- PostgreSQL tuple filters bind one array per column and match through `unnest`, keeping parameter counts constant for large reads, prepared selects, deletes and tuple-pinned grouped lookups. Field codecs, empty lists, null equality and duplicate tuple results retain their semantics.

### Breaking

- `tupleIn(model, fields, tuples, types)` now requires a PostgreSQL scalar type map as its fourth argument. Migrate `tupleIn(Row, ["name", "attempt"], tuples)` to `tupleIn(Row, ["name", "attempt"], tuples, { name: "text", attempt: "int4" })`, choosing the actual stored column types, including `text` for numbers stored as text. Use the scalar names in `PgTypes.OID` (for example, `int4` for integer and `int8` for bigint); array-valued and custom PostgreSQL types use explicit native SQL.

## 0.27.0 - 2026-10-30

### Added

- `changes/keys.ts` exports `recordKey` for raw record dependencies and `compositeId` for composite identities, including bigint components encoded as decimal strings.

### Changed

- SQL repository writes and manual invalidations build record keys through `changes/keys.ts`, sharing the format used by subscriptions. Existing key strings remain unchanged.

## 0.26.1 - 2026-10-30

### Fixed

- `mapSqlError` maps constraints whose declared names exceed PostgreSQL's 63-byte identifier limit. It matches the name PostgreSQL stores, clipped to 63 bytes at a character boundary, instead of sending those violations to the fallback.

## 0.26.0 - 2026-10-30

### Added

- `@shivaedev/server`: Configure a direct or session-mode change listener with `config.listenDatabaseUrl` or `LISTEN_DATABASE_URL`, falling back to the application connection when unset.
- `@shivaedev/sql`: Supply `listenerClient` separately from the writing `client` to `postgresChanges`; set `connectionSetting` to identify that connection in diagnostics.
- `@shivaedev/sql/postgresLayer.ts` provides `postgresLayer(url, options)` with one native `PgPool` shared by `PgClient` and `SqlClient`. Reserved connections and client queries share `maxConnections`, and Layer shutdown waits for every socket to close.
- `appDatabase` and database-backed `appHost` expose the application's native `PgPool` service for packages that need reserved PostgreSQL connections.

### Fixed

- Retry command-declared invalidation publication after the handler returns, with two bounded exponential backoffs. Exhausted retries preserve the committed result and resynchronize local live streams, then broadcast Resync to other PostgreSQL hosts when the change channel is reachable.
- Clarify that atomic record and bucket invalidation comes from the stored model and repository; command `invalidates` keys remain after-commit. No consumer API changes or migration are required.
- Retry worker-release heartbeat and poll failures on a bounded schedule, log their causes, and close the worker scope with the original cause when recovery fails. Heartbeats continue while jobs drain after a connection blip.
- Log change-listener loss and reconnect causes, and bound listener sub-scope cleanup without rewriting scope finalizers.
- Fail application database startup when its first PostgreSQL LISTEN or heartbeat fails, instead of waiting indefinitely.
- SQL decodes migration ledger, release ownership and change-coverage rows before using them. Malformed rows fail with `SchemaError` instead of being treated as current, pending or a different owner.
- SQL generates worker identities and change-listener heartbeat tokens through Effect's `Random` service.

### Breaking

- Listener startup deadlines now fail with `PostgresListenerError`, naming the connection setting, instead of `SqlError`. Consumers handling startup failures must also handle `PostgresListenerError` from `@shivaedev/sql/PostgresListenerError.ts`. Hosts using transaction-pooled application URLs must set `LISTEN_DATABASE_URL` or `config.listenDatabaseUrl` to a direct or session-mode connection to the same database. Native SQL startup failures still use `SqlError`.
- Server's PostgreSQL construction and address helpers move to sql. Consumers of `@shivaedev/server/adapters/postgresClient.ts` must compose `postgresLayer` from `@shivaedev/sql/postgresLayer.ts` and read the native `PgPool` or `PgClient` service instead. Address-only consumers import `databaseAddress` from `@shivaedev/sql/databaseAddress.ts` instead of `@shivaedev/server/databaseAddress.ts`.
- `postgresChanges` and `listenForChanges` now expose `SqlError` during acquisition. Consumers that required an infallible Layer or Effect must handle or propagate this error. `heartbeatTimeout` bounds the first LISTEN acquisition and its first heartbeat; retry startup at the application boundary if desired. Established listeners continue to reconnect.
- Schema component failures now reach SQL migration and readiness callers, server startup and test-sql migration helpers with their original error, tag and cause, and log the component name. Handle the component's own error instead of a wrapping `MigrationError` with kind `Failed`. When annotating migration options with fallible components, supply their error type as the second generic parameter; the default describes components that cannot fail.
- Declare `WorkerRelease` through `defineService`. Consumers using the old class as a type must use `Context.Service.Identifier<typeof WorkerRelease>`; yielding the service and providing its value stay the same.

## 0.25.0 - 2026-10-30

### Changed

- Require the Effect 4.0.6 stack.

### Fixed

- Publish committed SQL invalidations immediately for their owning database, including when another database has an open transaction.

### Breaking

- `@shivaedev/sql`: migration-body SQL failures now propagate as native typed `MigrationError` failures. Handle them with `Effect.catchTag("MigrationError", ...)` instead of defect recovery; migration-body defects remain defects.
- `@shivaedev/http`: bounded request-body reads use the native reader and its connection cleanup. Do not assume a rejected upload can drain an arbitrarily large unread body and reuse its connection; allow the HTTP client to open a new connection. The optional Node platform peer is no longer required by this package.

## 0.24.0 - 2026-10-28

### Added

- `mapSqlError` maps named unique, foreign-key and check violations to application errors and all other SQL failures to a supplied fallback. Use the mapper with `transact`'s `onSqlError` or `Effect.mapError`.
- Mark model fields with `bucket(schema)` from `@shivaedev/changes/buckets.ts`. SQL repositories announce each written record and its old and new buckets after commit, including inserts, deletes, void writes and conflict writes. Bucket codecs decode stored values before building query keys; absent values have no bucket. Bucket writes require PostgreSQL 18 or later for atomic old-row observations.

### Breaking

- `upsert` returns `{ row, inserted }` and `upsertMany` returns an array of these results. Read the decoded model from `result.row` instead of the result itself, or destructure `{ row }`. Conditional upserts keep their tags and add `inserted: true` or `false` wherever they return a row; `Unchanged` still has no row.
- `withChangeCoverage` now requires every declared record and bucket key, and a table name alone no longer covers a raw write. Migrate `covers` values from strings to typed item and bucket keys, and record `invalidationKeys(changedKeys)` through `invalidateOnCommit`. Repository writes declare their own keys automatically; raw writers declare all affected records and buckets.
- Bulk repository writes retain every record key instead of replacing them with `<table>:*` above 1,000 rows. Consumers observing raw notifications should handle the complete key set, which can span several NOTIFY payloads.
- Direct callers of the repository implementation helpers must pass a `RepositoryChanges` boundary to `makeCompositeCrud`; `versionedStatements` no longer returns `returningKeys`. Use the boundary's `returning()` fragment so void writes retain the row's bucket fields.

## 0.23.0 - 2026-10-27

### Added

- SQL stories can declare domain read keys that cover written tables with `withChangeCoverage(body, { covers })` and assert committed change keys with `expectPublished(keys)`.
- Contract stories can observe a viewer's live stream with `watchHints` and use `heard(viewer, keys)` to await allowed hints or report denied keys as unheard on the story clock.

## 0.22.0 - 2026-10-27

### Breaking

- Rename `@shivaedev/effect-sql` to `@shivaedev/sql`. Change dependency declarations and imports from `@shivaedev/effect-sql/...` to `@shivaedev/sql/...`; module paths inside the package are unchanged.

## 0.21.0 - 2026-10-25

### Added

- Versioned repositories accept composite keys so a consumer app can keep ownership and version predicates in one atomic write. `OptimisticConcurrencyError.reason` distinguishes `missing` from `stale` under the full key without exposing stored row data.
- Versioned repositories with `conflictColumns` support `insertOrIgnore`, initializing the version to zero while leaving conflicting rows untouched. Unconditional upserts remain unavailable.
- Unversioned repositories accept `update(input, { onMissing: "fail" })` to return a typed `NoSuchElementError` when no row matches a single-column or composite key. Updates still decode the returned row and announce changes only after commit; missing rows announce nothing. Calls without the option retain their missing-row defect, and versioned repositories retain their typed optimistic concurrency failures.

## 0.20.0 - 2026-10-25

### Added

- `effect-sql` logs one lost warning per PostgreSQL listener outage and an info line after recovery, with `downtimeMs` since that warning and `streamCount` for the live streams resynchronized. Failed reconnect attempts log at debug. Initial successful startup logs neither outage line, and outage diagnostics omit database error causes and connection details.
- `effect-contract`'s `makeLiveServer.resync` reports the number of open live streams it marked for reconciliation, excluding streams whose scopes have closed.

### Breaking

- Direct `postgresChanges` callers must supply `resync: Effect.Effect<number>` instead of `Effect.Effect<void>`. Pass `makeLiveServer.resync` unchanged, or return the number of open streams marked by your own stream owner.

## 0.19.0 - 2026-10-25

### Added

- Repositories run typed grouped aggregates with model-derived group columns, numeric and boolean summaries, filters, ordering and limits.
- effect-sql records the database release after successful migrations and coordinates worker drain with typed PostgreSQL heartbeat rows.
- effect-pg-boss pauses fetching while the database belongs to another release, finishes active jobs, and resumes when its release owns the database again.
- Platform migration options accept an optional `release` for deployment migration and worker readiness.
- Generated workers step aside for a newer release and drain on SIGTERM, with queue expiry, stop timeout and Railway draining configured together.

### Changed

- `latestPerGroup` reads each pinned group through its index and stops after `limit` rows.

## 0.18.0 - 2026-10-25

### Added

- effect-contract item reads refresh on their collection-wide `<collection>:*` key, with live hints naming each affected subscribed item.
- `@shivaedev/effect-sql` exports `pendingPostgresMigrations` to read pending ledger migration IDs and names and schema component names and details.
- `@shivaedev/platform` logs migration wait start, periodic progress, completion and timeout through Effect's logger with pending migration and component annotations. `migrations.progressInterval` controls progress logging independently of polling and defaults to 30 seconds.

### Changed

- `@shivaedev/create-app`'s starter worker uses the host's migration wait logs and keeps its job readiness line.

### Breaking

- effect-sql writes returning more than 1,000 rows across all chunks of a single call announce `<table>` and `<table>:*` instead of item keys. Code registering raw `<table>:<id>` Reactivity keys outside effect-contract must also register `<table>:*`.

## 0.17.0 - 2026-10-25

### Added

- Repositories expose `count({ where })` with the same filters as `findMany`, returning a decoded number. Omit the filter to count every row; an empty table returns `0`.

## 0.16.0 - 2026-10-25

### Added

- PostgreSQL repository upserts accept a typed `updateWhere` filter, including `excluded` column comparisons, and return inserted, updated or unchanged outcomes. Conditional `upsertMany` returns one outcome per input in a single transaction, preventing stale sync revisions from overwriting newer rows.

## 0.15.0 - 2026-10-25

### Added

- Repository `findMany` and `select` filters accept typed `gt`, `gte`, `lt` and `lte` bounds, including UTC timestamps, and `like` text patterns, with runtime operand validation through model codecs.
- Match several model fields together with `tupleIn(model, fields, tuples)` in `findMany`, `select` and unversioned `delete` filters. Tuples use each field's decoded type and codec, combine with other filters, and bind large lists as parameters. An empty tuple list matches nothing.

## 0.14.0 - 2026-10-25

### Added

- Migration options accept schema components beside the numbered loader. Components apply after the ledger commits and report pending work through the same readiness check and host wait loop.
- `pgBossSchema` registers pg-boss installation and upgrades as a schema component, reporting the schema's installed and required versions.

### Changed

- Generated apps migrate pg-boss through their migration list and start producers and workers with schema migration disabled.

### Fixed

- Migration-step controllers capture schema-component services when constructed, keeping subsequent migration calls free of external service requirements.

## 0.13.1 - 2026-10-24

### Changed

- Require Effect and its companion packages at exactly 4.0.5. Generated applications use the same versions.

## 0.13.0 - 2026-10-19

### Added

- Repositories without a version column accept `delete(where: FindManyFilter<Model>)` with model-typed equality and `{ in: [...] }` filters alongside existing primary-key deletes. List values use field codecs, empty lists delete nothing, and deleted row keys are announced only after commit.

## 0.12.0 - 2026-10-19

### Added

- Repositories expose `latestPerGroup({ partitionBy, orderBy, limit, where })` to read up to N rows per group in one statement, with typed filters applied before ranking and Schema-decoded results. `LatestPerGroup` and the existing `OrderBy` type are exported from `repository.ts`; the ordered sort keys include the caller's stable tie-break column.
- `findMany` accepts a nonempty `orderBy` list of `{ field, direction }` entries, applying each in order to break ties with independently chosen directions. The single-object form and model field validation remain supported.

## 0.11.0 - 2026-10-19

### Added

- `findMany` and `select` accept model-typed `{ in: [...] }` filter entries alongside equality entries. Each list value uses its field codec, empty lists match no rows, and array field values retain equality semantics. The `FindManyFilter` type describes these query filters.

## 0.10.0 - 2026-10-19

### Added

- Repositories expose `select`, `insertFromSelect` and `insertFromSelectOrIgnore` to copy filtered projections into mapped target columns with compile-time name and type checks, Schema-decoded returned rows and transaction rollback. `RepositorySelect`, `InsertFromSelect` and `SelectWrites` describe the new query and write shapes; `makeInsertFromSelect` and `makeConflictClause` build their native SQL fragments.

## 0.9.0 - 2026-10-19

### Added

- `makeRepository` accepts `conflictWhere` alongside `conflictColumns` to target partial unique indexes for `insertOrIgnore`, `insertManyOrIgnore`, `upsert` and `upsertMany`. Predicates use the existing typed equality filter, encode decoded field values and bind parameters; unmatched indexes fail with native `SqlError`.
- `repositoryFilter.ts` exports the shared `RepositoryFilter` type and `makeFilter` builder used by query and conflict predicates.

## 0.8.1 - 2026-10-19

### Fixed

- Repository writes to a table whose composite key includes a `bigint` column no longer fail with "Do not know how to serialize a BigInt"; their item keys encode each `bigint` key value as its decimal string, the same way a single-column `bigint` key is encoded.

## 0.8.0 - 2026-10-19

### Added

- `advisoryXactLock(key: bigint | string)` takes a PostgreSQL transaction-scoped advisory lock inside `transact`, with string keys hashed by `hashtextextended(key, 0)`. `AdvisoryLockOutsideTransaction` is the typed failure when no transaction is active. `migratePostgres` uses the same lock function.

## 0.7.0 - 2026-10-18

### Added

- Repository insert, update, delete, conflict and batch writes record the table key and returned row item keys through the existing commit channel, including generated IDs and void writes. Transactions deduplicate keys and discard rolled-back writes.
- PostgreSQL migration batches own the same commit boundary, so repository seed and upgrade writes announce after the batch commits.
- Low-level composition exposes `repositoryChanges(sql, table, columns)`, `RepositoryChanges`, and `repositoryWrites(model, sql, options, changes)`.
- `testing.ts` exports `withChangeCoverage(body)` and `UnannouncedWrites`; PostgreSQL transaction statistics catch tables written without a recorded table key. `transact.ts` exports `ChangeObserver` for observing that channel.

### Breaking

- Repository writes now open their own `transact` boundary. Use `transact` for an enclosing transaction instead of bare `sql.withTransaction`, and remove explicit invalidations for repository table/item keys. Keep explicit invalidations for derived keys. Standalone batch calls now roll back all chunks together. Direct callers of `makeInsertMany`, `makeConflictWrites` or `makeVersionedWrites` must supply `options.changes` from `repositoryChanges`, or use `makeRepository`.

## 0.6.0 - 2026-10-18

### Added

- effect-sql exports `MIGRATIONS_DIRECTORY` and `MIGRATION_FILE_PATTERN` from `migrationConvention.ts`, and `migrationsFromDirectory(root)` to discover the app's sequentially numbered migration files with Effect's filesystem loader.
- create-app ships the starter's discovered `src/server/migrations/` folder and validates its zero-padded sequential filenames when packing the template.
- effect-sql exports `clientOptions(options, { snakeCase? })` and `SqlNameTransforms` from `clientOptions.ts`. New clients configured with this helper use Effect SQL's native camelCase-to-snake_case query names and snake_case-to-camelCase results by default. Pass `{ snakeCase: false }` to preserve native names, or supply native transform functions in the options.
- Platform's app database and app host configuration accept native `transformQueryNames` and `transformResultNames`, so applications can use effect-sql's client options without replacing the host's database layer.

### Changed

- Newly generated applications configure snake_case SQL columns through effect-sql. The starter migrates existing note ownership and word-count columns while retaining camelCase model fields.

## 0.5.2 - 2026-10-18

### Changed

- `migratePostgres` rejects loaded migration IDs at or below the latest applied ID that are missing from the ledger with a typed native `MigrationError` (`kind: "BadState"`) naming those IDs; a deployment that relied on silently skipping them now fails. Migrations run in ID order, including with a custom loader.

## 0.5.1 - 2026-10-18

### Fixed

- Align published framework dependencies with the current releases.

## 0.5.0 - 2026-10-17

### Added

- Unversioned repositories expose `insertMany(inputs)`. Repositories declaring `conflictColumns` also expose `insertManyOrIgnore(inputs)` and `upsertMany(inputs, { updateColumns })`, with model-derived insert inputs, decoded model arrays, bounded SQL chunks and caller-owned native transactions. Empty batches return an empty array without writing.
- `assertPostgresMigrations({ loader, table? })` in `assertPostgresMigrations.ts` verifies required migration IDs and names in the native ledger without executing migrations or creating a ledger. Missing or pending migrations fail with native `MigrationError` (`kind: "BadState"`); later ledger entries are allowed for rolling deployments.

## 0.4.0 - 2026-10-16

### Added

- `makeRepository` accepts a composite `idColumn` tuple; `findById` and `delete` accept the full key object, and updates match every key column through the model's codecs.
- Unversioned repositories with declared `conflictColumns` expose `insertOrIgnore(input)` returning an optional decoded model and `upsert(input, { updateColumns })` returning the inserted or updated model. Inputs use the model's insert schema, selected update columns exclude primary and conflict keys, and writes participate in native transactions. PostgreSQL tests cover these paths.

## 0.3.0 - 2026-10-13

### Changed

- A failed `COMMIT` inside `transact` fails with a typed `SqlError` mapped through `onSqlError` instead of a defect.

### Breaking

- Requires stable Effect 4.0.4 in place of 4.0.0-rc.112. Effect 4.0.4 moves the former `effect/unstable/*` modules to `effect/*` and renames constructors such as `Config.string` to `Config.String`. Install `@effect/sql-pg` 4.0.4 alongside it, whose native PostgreSQL client replaces `pg`.
- `PostgresChangeClient.listen` returns a scoped `Queue` of notifications, matching `PgClient.listen` in `@effect/sql-pg` 4.0.4.
- JSON and JSONB columns are not supported. A repository write of a plain object to one fails with `SqlError`; give structured data its own columns or table.
- PostgreSQL `int8` values read as `bigint` (use `Schema.BigInt`), `date` values read as `YYYY-MM-DD` strings, and `timestamp without time zone` values are read and written as UTC wall time.

## 0.2.1 - 2026-10-12

### Added

- Repositories accept an optional `versionColumn`: inserts initialize it to zero, updates match the expected version and increment it atomically, and deletes require the expected version. Stale or missing rows fail with typed `OptimisticConcurrencyError`; returned updated models carry the new version. PostgreSQL tests cover concurrent writers, versioned deletion and void writes. Unversioned repositories retain native CRUD behavior.
- `postgresChanges` in `postgresChanges.ts` binds `transact` to PostgreSQL LISTEN/NOTIFY using the writing transaction's SQL client. Each process delivers committed string or finite-number invalidation keys into local Reactivity. Rollback sends no notification.
- The scoped listener uses a heartbeat to detect silent connection loss, resyncs live streams before cleanup on loss and again on recovery, and retries with a fresh subscription. Each native listener finalizer is bounded by `heartbeatTimeout`, so a stalled UNLISTEN does not block connection release, retry or process scope shutdown. UTF-8 payloads are split below PostgreSQL's 8,000-byte NOTIFY limit; an oversized individual key or unsupported key rolls back the transaction.
- `BeforeCommit` and `CommittedSink` in `transact.ts` expose the SQL channel's binding seams.

### Changed

- Give the package an agent north star, a model-to-query usage guide, and dedicated north-star and roadmap docs; publish `docs/` alongside the README while keeping agent instructions out of npm.
- Build package JavaScript, declarations and source maps with TypeScript 7.

## 0.2.0 - 2026-10-04

### Changed

- Breaking: no root entry and no module that re-exports another. `exports` maps one `"./*.ts"` pattern to every module (`src` under the `source` condition, `dist` otherwise), so you import the module that defines a name, and a bundler sees only the modules you use. Where each name now lives:
  - `@shivaedev/effect-sql`: `@shivaedev/effect-sql/repository.ts` (`FindMany`, `makeRepository`), `@shivaedev/effect-sql/transact.ts` (`InvalidationKeys`, `TransactOptions`, `invalidateOnCommit`, `transact`), `@shivaedev/effect-sql/migrations.ts` (`PostgresMigrationOptions`, `migratePostgres`)
- `makeRepository` and `FindMany` moved out of the deleted entry file into `repository.ts`.

## 0.1.1 - 2026-10-04

### Changed

- Imports that leave their folder go through `#` aliases declared in the `imports` field of `package.json`: `#*.ts` resolves to `src` under the `source` condition and to `dist` otherwise, and `#test/*` names a test file. The published modules and declarations name the package's own files through these aliases.

- Consolidate duplicate test cases around observable package behavior.

- Validate packed consumers and executable bins through the shared workspace gate.

- Build with the `@shivaedev/quality` tsconfig presets, which target ESNext and allow only erasable TypeScript syntax.

- Type-check with TypeScript 7 only. TypeScript 6 still builds the package.

- Lint and format with the `@shivaedev/quality` Biome preset through `quality lint` at the repository root, which replaces the package's `check` script.

- Run tests through the `@shivaedev/quality` Vitest projects, which take a test's environment from its file name. Type tests are named `*.typecheck.test.ts`.

- Keep `package.json` in sort-package-json key order, checked by `quality lint`.

## 0.1.0 - 2026-09-26

### Added

- Add native Effect model repositories with schema-derived equality filters,
  selected result decoding, ordering and limits.
- Treat `undefined` filter values as unconstrained and fail with `SchemaError`
  for field names outside the model.
- Add `transact` and `invalidateOnCommit`, built on `@shivaedev/effect-changes`:
  native transactions with mapped SQL errors and Reactivity invalidation only
  after the outermost commit.
- Keep one invalidation set per `SqlClient`: `invalidateOnCommit` marks the set
  of its own `SqlClient`, a transaction on another database nested inside
  `transact` announces its own commit, and a `transact` re-entered on a database
  with an open outer transaction joins it as a savepoint.
- Die when `invalidateOnCommit` runs after its transaction finished instead of
  dropping the keys, and when `transact` or `invalidateOnCommit` runs inside a
  native transaction that `transact` did not begin.
- Log an invalidation that fails after `COMMIT`, for example a Reactivity
  subscriber that throws, as an error and return the committed result, so
  callers do not retry writes that already landed. The same applies to
  `invalidateOnCommit` outside a transaction.
- Announce the keys when a caller is interrupted while `COMMIT` is in flight and
  the database committed.
- Add `migratePostgres`: run Effect SQL migrations under a transaction-scoped
  advisory lock with a required `lockTimeout`. An infinite `lockTimeout` becomes
  PostgreSQL's `lock_timeout = 0` (no timeout).
