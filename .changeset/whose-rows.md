---
"@shivaedev/admin": patch
"@shivaedev/calendar": patch
"@shivaedev/create-app": patch
"@shivaedev/feedback": patch
"@shivaedev/identity": patch
"@shivaedev/photos": patch
"@shivaedev/platform": patch
"@shivaedev/push": patch
"@shivaedev/quality": minor
"@shivaedev/sql": minor
---

### Breaking

- `@shivaedev/sql`: Every read, change and delete of a table with an `owner` says whose rows it means, or does not compile. This changes only an app's server; its screens stay as they are, on React and on Effect UI.
  - A list: add the owner to `where`, as in `findMany({ where: { userId } })`. The same goes for `findOne`, `count`, `aggregate`, `latestPerGroup`, `recentlyDeleted`, `restore` and a `delete` with a filter.
  - One row: `findById({ id, userId })`, `update({ id, title, userId }, …)` and `delete({ id, userId })`, also when `idColumn` is only `id`. `idColumn: ["id", "userId"]` can become the plain `id` again. A collection's `item(id)` then takes the plain id as well.
  - Everybody's rows, in a job, an admin page or a public page: `where: { userId: anyone }`, from `@shivaedev/sql/anyone.ts`. A job that got only an id reads the row with `findOne({ where: { id, userId: anyone } })` and then knows its owner. Never take an id from the browser this way, unless the next line checks who may see the row.
  - Rows of a list, a family or a team have no owner. Mark that column with `sharedWith` from `@shivaedev/sql/sharedWith.ts`; reads, changes and deletes then name it in the same way. Beside an `owner`, mark it only when everybody in the group may see every one of those rows: a surprise is not shared with the family.
- `@shivaedev/sql`: `upsert` and `upsertMany` leave a row alone that is somebody else's and stop with a defect. To take it over on purpose, such as a phone that another person signs in on, add `updateWhere: { userId: anyone }`.
- `@shivaedev/sql`: `delete` and `restore` refuse an entry that is `undefined`, because a lost id would take everything that the rest of the filter matches.
- `@shivaedev/sql`: `insertOrFind` is there only when `conflictColumns` are part of `idColumn`.
- `@shivaedev/sql`: `allRows` is gone. Name the rows, or write `` sql`delete from …` ``.

### Quality rules

- `@shivaedev/quality`: `boundaries/whose-sql` reports SQL of your own that reaches a table of somebody's rows without comparing the column that says whose. Compare it, or write `where ${anyone}` where everybody is meant.

### Fixed

- `@shivaedev/sql`: An `owner` inside `Model.FieldOption` or another transformation counts. Before, those rows were missing in the copy of a person's data and stayed when they deleted their account.
