---
"@shivaedev/jobs": patch
"@shivaedev/server": minor
"@shivaedev/sql": minor
---

### Breaking

- `@shivaedev/server`: Remove the host option `rpcPath`. The RPC endpoint is `/rpc`, where the app's client already looks for it.
- `@shivaedev/sql`: Remove the second argument of `clientOptions`, `{ snakeCase }`. For columns that are named like the fields, pass `transformQueryNames: identity` and `transformResultNames: identity` in the first one.

### Changed

- `@shivaedev/jobs`: The types of the pg-boss client describe only what the package calls.
