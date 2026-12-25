---
"@shivaedev/quality": minor
---

### Breaking

- `manifests/exports-shape` now also checks that a source condition comes first in `exports` and `imports`, and `manifests/source-first` is gone. Nothing changes unless a script runs that rule by its id.

### Changed

- `files/named-after-export` no longer reads a name out of `export default …`, which `biome` reports anyway.
- `manifests/no-test-kits` leaves explicit subpaths to `manifests/exports-shape`, which refuses them.
- `manifests/application` asks for the exact `"@shivaedev/*"` entry in `publicHoistPattern`.
- `tests/story-engine` reports a spec that reads `SqlClient` only to call `withTransaction`. Give the kit a verb for it.
