---
"@shivaedev/contract": minor
---

### Breaking

- `@shivaedev/contract`: `commandResult` is gone, because `invalidateOnCommit` announces the same keys and also works in a job or a helper, where `commandResult` failed. `return yield* commandResult({ invalidates: keys, result })` becomes `yield* invalidateOnCommit(keys); return result;`, with `invalidateOnCommit` from `@shivaedev/sql/transact.ts`.
