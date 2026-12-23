---
"@shivaedev/sql": minor
---

### Breaking

- The pool option `minConnections`, which no app set, and the modules `MigrationStartedAt.ts` and `postgresRelease` of `postgresRelease.ts` are gone. `migratePostgres` with `release` still records the release.

### Fixed

- A filter with a wrong value names its field and operator, as in `at ["note"]["gt"]`. Before, the error said only which type was expected.
