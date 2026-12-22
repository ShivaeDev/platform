---
"@shivaedev/contract": minor
"@shivaedev/server": minor
---

### Changed

- `@shivaedev/server`: `browserErrorRoute` is no longer documented for use on its own. Set `browserErrors` on `appHost`, which serves the route with the host's sessions and proxy trust.

### Breaking

- `@shivaedev/server`: The listener connection has no setting of its own: `LISTEN_DATABASE_URL` and `config.listenDatabaseUrl` are gone. Point `DATABASE_URL` at a direct or session-mode connection; the listener keeps one connection of that pool. Behind a transaction pooler the host refuses to start and names the setting.
- `@shivaedev/contract`: `publicConfig` is gone. Declare an ordinary query that returns the public values.
- `@shivaedev/server`: `publicConfigLayer` is gone. Read the public values in that query's handler.
