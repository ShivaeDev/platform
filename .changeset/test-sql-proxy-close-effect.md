---
"@shivaedev/test-sql": minor
---

### Breaking

- `@shivaedev/test-sql`: The proxy that `disconnectProxy` acquires has `close` as an `Effect<void>` instead of a function that returns a Promise. Closing the proxy's scope still closes it; code that called `proxy.close()` yields `proxy.close` instead.
