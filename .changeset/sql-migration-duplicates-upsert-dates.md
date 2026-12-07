---
"@shivaedev/server": minor
"@shivaedev/sql": minor
---

### Added

- `@shivaedev/sql`: `upsert` fills `Model.DateTimeInsertFromDate` and `Model.DateTimeUpdateFromDate` from the fiber's `Clock` when it inserts, like `insert`. When it hits the conflict it writes only its `updateColumns`, so it sets `updatedAt` from the clock only when `updateColumns` lists `updatedAt`, and it keeps the stored `createdAt`.

### Breaking

- `@shivaedev/sql`: A numbered `.sql` file in a folder that `loadMigrationsIn` reads is now a migration of its own. A `.ts` migration that reads a `.sql` file with the same id, such as `0001_init.ts` beside `0001_init.sql`, now fails the run with `MigrationError` (`kind: "Duplicates"`) before any migration applies, and the message names both files and how to separate them. To migrate, move the `.sql` files that `.ts` migrations read out of the `migrations` folder and point the `.ts` files at their new paths, or delete each `.ts` wrapper and let its `.sql` file run as the migration. Move the files when a wrapper does more than run its SQL, such as a ledger check.
- `@shivaedev/server`: `migrationsIn(directory)` loads the `migrations` folder with `loadMigrationsIn` from `@shivaedev/sql`, so a numbered `.sql` file there is now a migration of its own, and a `.ts` migration beside a `.sql` file with the same id fails the run with `MigrationError` (`kind: "Duplicates"`). Migrate as the `@shivaedev/sql` entry describes: move the `.sql` files that `.ts` migrations read out of the `migrations` folder, or delete each `.ts` wrapper and let its `.sql` file run.
