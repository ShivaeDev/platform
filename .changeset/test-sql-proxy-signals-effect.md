---
"@shivaedev/test-sql": minor
---

### Breaking

- `@shivaedev/test-sql`: The `disconnectProxy` signals `disconnecting`, `allHeld` and `dropped` are `Effect<void>` values instead of Promises. Replace `Effect.promise(() => proxy.allHeld)` with `proxy.allHeld`, and the same for the other two. Each completes at once when its event has already happened.
