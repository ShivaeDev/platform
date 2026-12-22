---
"@shivaedev/contract": patch
"@shivaedev/http": minor
---

### Breaking

- `@shivaedev/http`: `InvalidBodyLimit` is gone, and `ApiClientError` no longer has the reason `"invalid-limit"`. A body limit is a number you write in your own code, so nothing checks it when a response arrives; `NaN` and `Infinity` now mean no limit. Remove the handling of both.

### Changed

- `@shivaedev/contract`: a live subscription that falls behind by more than 256 changes reruns only the queries those changes touch. Before, it reran every query of the subscription.
- `@shivaedev/contract`: the `pending` count of a paused live connection no longer stops at 256.
