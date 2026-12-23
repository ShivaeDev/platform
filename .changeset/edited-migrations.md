---
"@shivaedev/build": minor
"@shivaedev/local-postgres": minor
"@shivaedev/server": minor
---

### Added

- `@shivaedev/build`: `pnpm dev` says so when you save a migration that is applied already. The database keeps the first version, so write a new migration or run `pnpm db:setup --fresh`.
- `@shivaedev/server`: `setupDatabases` takes `--fresh` from the command line, so `pnpm db:setup --fresh` empties your local development database. The test database stays, and a database on another machine is refused.
- `@shivaedev/local-postgres`: `emptyDatabase` deletes a local database and makes it again.
