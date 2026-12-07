---
"@shivaedev/server": patch
"@shivaedev/sql": patch
---

### Changed

- `@shivaedev/server`: spans use the `Server.` prefix. Update dashboards and alerts that match these names:
  - `Platform.hostTransport` → `Server.hostTransport`
  - `Platform.development` → `Server.development`
  - `Platform.setupDatabases` → `Server.setupDatabases`
- `@shivaedev/sql`: spans outside a service use the `Sql.` prefix; the `WorkerRelease` service keeps naming its operations after itself. Update dashboards and alerts that match these names:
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
- `@shivaedev/sql`: the per-value helpers `PostgresChanges.encodeKeys`, `Sql.compositeRecordKey` and `WorkerRelease.registerClock` no longer open spans; their work appears under the calling operation's span.
