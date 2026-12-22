---
"@shivaedev/test-kits": minor
---

### Breaking

- `contract/settledQueries.ts` is gone. A story reads a mounted query with `AtomRegistry.getResult(registry, query, { suspendOnWaiting: true })`, or waits for its next answer on the `completed` count of `querySignals(query)` from `@shivaedev/contract/querySignals.ts`.
