---
"@shivaedev/identity": minor
"@shivaedev/local-postgres": minor
"@shivaedev/server": minor
---

### Breaking

- `@shivaedev/identity`: Remove `localOwner`, `machineTokens` and `machineTokenMigration`, the sign-in for an app that one person runs on their own computer; an app that needs them stays on the last version or carries the code itself.
- `@shivaedev/local-postgres`: Remove `appPostgres`, `migrateAppPostgres`, `prepareAppPostgresData`, `hostPostgresBinaries` and their errors, the PostgreSQL that an installed app brings along; an app that needs it stays on the last version or carries the code itself.
- `@shivaedev/server`: Remove `config.socketPath` of `appHost`, which served an app on a Unix socket; an app that needs it stays on the last version or carries the code itself, and every other app listens on its port as before.
