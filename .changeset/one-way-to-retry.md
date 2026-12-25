---
"@shivaedev/react": minor
---

### Breaking

- `queryRoute(…)` no longer returns `useRetry`. A route without an `errorComponent` of its own shows Retry already. In an `errorComponent`, call `registry.refresh(query)` and then `router.invalidate()`.
