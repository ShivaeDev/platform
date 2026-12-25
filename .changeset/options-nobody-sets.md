---
"@shivaedev/jobs": patch
"@shivaedev/sql": minor
---

### Breaking

- `@shivaedev/sql`: Remove the second argument of `clientOptions`, `{ snakeCase }`. For columns that are named like the fields, pass `transformQueryNames: identity` and `transformResultNames: identity` in the first one.

### Changed

- `@shivaedev/jobs`: The types of the pg-boss client describe only what the package calls.
