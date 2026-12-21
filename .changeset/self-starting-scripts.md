---
"@shivaedev/quality": minor
---

### Added

- `code/unused` counts a file as used when it starts itself with a top-level `runMain`, a top-level `defineScript(...)` or an `import.meta.main` guard, so a new script needs no line in `entries`. `effect/boundary` accepts a script that starts through `defineScript` as an entry module, by the same definition.
