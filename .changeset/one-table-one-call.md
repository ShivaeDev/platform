---
"@shivaedev/calendar": minor
"@shivaedev/identity": minor
"@shivaedev/push": minor
"@shivaedev/server": patch
"@shivaedev/sql": minor
"@shivaedev/test-kits": minor
---

### Added

- `@shivaedev/test-kits`: A test that starts your app with `startedHost` fails when no unique constraint backs the key of a repository or its `conflictColumns`, and when two models describe one table. It names the table, the constraints it has and the repair.

### Changed

- `@shivaedev/sql`: The message of `OptimisticConcurrencyError` says which table, which version was expected, and whether somebody else saved the row or there is none.
- `@shivaedev/server`: The host keeps the keys of every repository, so that the tests can compare them with the database.

### Breaking

- `@shivaedev/sql`: A table is one call, `export const Books = defineRepository(Book, { table: "books" })`, and `makeRepository` is gone. To move a repository:
  1. Write the model first and one object of options. `table` is the old `tableName`, or the old `collection` itself when the client reads the table. The `id` of the service goes; code that lists it in a type names `"table books"`.
  2. Delete `versionColumn`, `idColumn: "id"`, and `conflictColumns` that repeat the key. A number named `version` that an insert leaves out counts the edits by itself, and two rows with one key are the same by themselves.
  3. Where the old form had `idColumn: ["id", "ownerId"]`, look at the primary key in the migrations. If `id` alone is unique, delete the option. If the key has both columns, keep it, and delete `conflictColumns: ["id"]`. Never delete only one of the two.
  4. An `initialize` that only named several repositories becomes one `defineRepository` for each table, and its layers go into `services` with `Layer.mergeAll`. An operation of its own becomes an `Effect.fn` function that yields the repositories it needs. Where the table must stay hidden behind such operations, keep a service and give its layer the repository with `Layer.provide(Books.layer)`.
  5. Type check, then run one test that starts the app. It names every key that the database does not back.
- `@shivaedev/calendar`: `CalendarConnections` and `CalendarSignIns` are plain repositories without operations of their own. Connect, read and end a calendar through `Calendar`.
- `@shivaedev/identity`: `PersonalTokenRows` is a plain repository. `create`, `recognizes` and `use` are on `PersonalTokenStore` from `server/personal-tokens/service.ts`; in place of `ofOwner` and `revoke`, call `findMany` and `delete` of the repository with the `owner`.
- `@shivaedev/push`: `PushAnswers`, `PushChoices`, `PushDevices` and `PushStanding` are plain repositories. In place of their operations, call `registerDevice`, `devicesOf`, `chooseKind` and `choicesOf` from the files of these names in `server/`.
