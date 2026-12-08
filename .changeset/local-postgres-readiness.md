---
"@shivaedev/local-postgres": minor
---

### Breaking

- `@shivaedev/local-postgres`: `localPostgres` no longer takes `ReadinessOptions`, and the `ReadinessOptions` type is gone. Setup checks readiness up to 30 times, one second apart. Migrate by calling `localPostgres(environment)` without a second argument.
