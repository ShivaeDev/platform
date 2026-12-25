---
"@shivaedev/deploy": minor
---

### Breaking

- `railway/configurePostgres.ts` is gone. Use `databaseService`, which returns the same database together with its volume.
