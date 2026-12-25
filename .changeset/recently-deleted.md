---
"@shivaedev/sql": minor
"@shivaedev/server": minor
---

### Added

- `@shivaedev/sql`: `keepDeleted("lists")` from `@shivaedev/sql/keepDeleted.ts` in a migration, and `keepsDeleted: true` on the repository, let people take a delete back for 30 days. `delete` then sets the row aside, `recentlyDeleted({ where })` lists what was deleted, and `restore({ id })` brings it back with everything that belongs to it. Queries that name the table no longer find such a row, also not SQL that you write yourself. The [guide](https://github.com/ShivaeDev/platform/blob/main/packages/sql/docs/recently-deleted.md) says what to check in the rest of your SQL.
- `@shivaedev/server`: An app with `jobs` erases the rows of such a table for good 30 days after somebody deleted them. The Jobs page shows this as **Erase deleted rows**.
