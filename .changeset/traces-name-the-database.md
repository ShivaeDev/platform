---
"@shivaedev/errors": patch
"@shivaedev/sql": patch
---

### Fixed

- `@shivaedev/sql`: the spans of a query name the database of `DATABASE_URL`. They said `postgres` for every database.

### Changed

- `@shivaedev/errors`: the check for fields that are secret in one place and public in another leaves no traces. An app wrote one for each of its operations at every start.
