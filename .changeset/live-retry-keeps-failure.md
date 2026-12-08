---
"@shivaedev/contract": patch
---

### Fixed

- A live query's automatic retry or resume keeps showing the failure without `waiting`, so a screen built on `useQuery` keeps showing an outage's message instead of flipping back to its loading state on every retry. `isClientIdle` still counts the reread as busy until it answers, and only an explicit refresh shows the failure as waiting.
