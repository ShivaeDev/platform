---
"@shivaedev/quality": patch
---

### Changed

- `@shivaedev/quality`: `quality ci` lints, type-checks and builds at the same time and runs the tests after that, which halves the wait before the tests in most apps. It runs the `generate` script once before them. A `typecheck` or `build` script must not need what `lint` or the other one writes.
