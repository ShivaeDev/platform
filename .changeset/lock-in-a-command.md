---
"@shivaedev/sql": minor
---

### Breaking

- `@shivaedev/sql`: `advisoryXactLock` outside a transaction ends with a defect that says to run it inside `transact()`, and the error `AdvisoryLockOutsideTransaction` is gone. Before, a command that took the lock did not pass `pnpm generate`. Delete a `catchTag("AdvisoryLockOutsideTransaction", …)` around it.
