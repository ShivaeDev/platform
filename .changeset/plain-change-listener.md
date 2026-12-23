---
"@shivaedev/changes": minor
"@shivaedev/contract": minor
"@shivaedev/server": minor
"@shivaedev/sql": minor
---

### Breaking

- `@shivaedev/sql`: `postgresChanges` takes no `heartbeatInterval`, `heartbeatTimeout` or `connectionSetting`, and `PostgresListenerError` is gone; delete them, a lost connection is replaced as before.
- `@shivaedev/server`: `config.changes` of `appDatabase` takes only `channel`.
- `@shivaedev/changes`: `CommandPublisher` has no `recover`; delete it from your own publisher.
- `@shivaedev/contract`: `resync()` of the live server returns nothing instead of the number of open streams.

### Changed

- `@shivaedev/server`: when a command is saved but its declared changes cannot be sent, the server logs one error, and open pages show the change when they next read.
