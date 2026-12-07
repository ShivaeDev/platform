---
"@shivaedev/quality": minor
---

### Added

- `@shivaedev/quality`: `code/unused` reports a `#` entry in a package manifest's `imports` that no module imports through, using knip 6.49's subpath check. Remove the entry, or import the module through it.

### Changed

- `@shivaedev/quality`: With knip 6.49, a tsconfig whose `extends` names a missing file no longer stops `code/unused`; `imports/resolvable` still reports it as TS5083. Repair the `extends` as before.
