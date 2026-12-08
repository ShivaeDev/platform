---
"@shivaedev/deploy": minor
---

### Breaking

- `@shivaedev/deploy`: `webService` and `workerService` no longer take a database as a third argument; each service names its database in its own `env`. Migrate `webService("web", config, database)` to `webService("web", { ...config, env: { ...config.env, DATABASE_URL: database.env.DATABASE_URL } })`, and do the same for `workerService`.
