---
"@shivaedev/sql": patch
---

### Fixed

- A client built with `clientOptions` no longer renames the keys inside `json` and `jsonb` values. Before, a stored `{ "item:cooked_fish": 1 }` read back as `{ "item:cookedFish": 1 }`, and a `sql.json(...)` fragment was written with its keys renamed. `clientOptions` now sets native `transformJson: false`, and `postgresLayer` passes `transformJson` to the client the way Effect's `PgClient` does. No migration is needed for `json` or `jsonb` model columns, because their values were always written as given. Rows written through `sql.json(...)` keep the snake_case keys they were stored with, so an app that read those keys back in camelCase should pass `transformJson: true`.
