---
"@shivaedev/quality": patch
---

### Fixed

- `effect/boundary` accepts a call to a throwing helper from a `test-support/` folder, where the helper itself was already allowed to throw. A helper that throws anywhere else outside `adapters/` stays reported at every call.
