---
"@shivaedev/changes": patch
"@shivaedev/sql": patch
---

### Fixed

- `@shivaedev/sql`: `readSql` binds a bucket or row key in the form its column stores. A key whose schema stores something else, such as a room kept as a letter, found no rows before, without an error.
- `@shivaedev/changes`: a key from `collection` whose schema stores another form than its value carries that schema, so `readSql` can encode it.
