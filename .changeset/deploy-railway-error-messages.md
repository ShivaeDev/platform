---
"@shivaedev/deploy": patch
---

### Fixed

- `@shivaedev/deploy`: When Railway's GraphQL API refuses a schedules call with an HTTP status, `RailwayGraphqlError` now includes Railway's own error messages after the status, such as `Railway GraphQL failed: HTTP 400: Volume instance not found`, instead of the status alone.
