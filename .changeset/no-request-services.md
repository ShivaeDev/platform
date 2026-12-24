---
"@shivaedev/server": minor
---

### Breaking

- `requestServices` is gone from modules and from `appHost`. Move the work of such a service into the operation that called it, and yield the caller there: `*run() { return yield* (yield* Visit).read(); }` becomes `*run() { const { id } = yield* SessionUser; … }`. What several operations share is an `Effect.fn` beside them, which yields the caller too.
