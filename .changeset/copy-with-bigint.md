---
"@shivaedev/identity": patch
"@shivaedev/sql": minor
---

### Added

- `@shivaedev/sql`: `rowText` from `@shivaedev/sql/rowText.ts` writes a row that a model encoded as JSON, with each `int8` value as text.

### Fixed

- `@shivaedev/identity`: The copy of a person's data is a whole file when one of their rows has an `int8` column. Before, the download answered 200 and broke off at that row. The number is in the file as text, with all its digits.
