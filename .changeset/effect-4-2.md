---
"@shivaedev/platform": minor
"@shivaedev/quality": patch
"@shivaedev/sql": minor
---

### Added

- `@shivaedev/sql`: `PgClient.queryTextValues` reads rows as PostgreSQL's text output, and inside a transaction it runs on the transaction's connection.

### Fixed

- `@shivaedev/quality`: `effect/service-parameters` no longer reads services from every installed library when the repository's folder carries its package's name. It counted the `Context.Reference` values of those libraries as services, so with Effect 4.2 a parameter holding a `Duration` was reported.

### Breaking

- `@shivaedev/platform`: The framework now requires `effect` and every `@effect/*` package at 4.2.0. Upgrade them together. Effect 4.2 moves `effect/Crypto` to `SecureRandom` from `effect/crypto`, `Migrator.fromFileSystem` to `effect/sql/MigratorFileSystem`, and `NodeSocket.layerWebSocketConstructorWS` to `NodeWS.layerWebSocketConstructor` from `@effect/platform-node/NodeWS`.
