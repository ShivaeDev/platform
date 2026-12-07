---
"@shivaedev/sql": minor
"@shivaedev/server": minor
---

### Added

- `@shivaedev/server`: `appHost({ browserTraces: true })` mounts `POST /_platform/otlp/v1/traces`, which decodes a browser's OTLP JSON trace export, masks it with the host's `RedactionPolicy` and forwards it through Effect's `OtlpProxy` with the server's collector endpoint and headers. Protobuf exports are refused with 415 and bodies over 512 KiB with 413.
- `@shivaedev/sql`: `postgresLayer` options accept native `PgPool`'s `connectRetrySchedule` and `acquireTimeout`, so a pool can wait for a database that is still starting instead of failing the first checkout. The host's database `config` passes them through.

### Fixed

- `@shivaedev/sql`: `sql.batch` on the PostgreSQL client from `postgresLayer` now sends its statements in one round trip and, outside `withTransaction`, runs them as one transaction. It previously ran each statement as its own round trip and autocommit transaction, so a failing statement left the earlier ones committed.

### Changed

- `@shivaedev/sql`: the change publisher sends a commit's `pg_notify` payloads as one batch before the commit instead of one round trip per payload. A `SqlClient` given to `postgresChanges` must therefore return native statements from its template tag, as `SqlClient.batch` requires.
