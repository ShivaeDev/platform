---
"@shivaedev/contract": minor
---

### Breaking

- `live()` from `@shivaedev/contract/live.ts` no longer takes `retryDelay`. A live subscription always retries after one second and backs off to a nominal 30 seconds. Drop the option.
- `liveRetry()` from `@shivaedev/contract/liveRetry.ts` no longer takes `delay` in its options. It always starts its backoff at one second. Pass only `resume`, or no options.
