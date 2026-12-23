---
"@shivaedev/server": minor
---

### Breaking

- `@shivaedev/server`: `rerunQuery` is gone from the exports. The host reruns the queries of an open page itself, so an app that used it deletes the import and serves its contract with `webHost`.
