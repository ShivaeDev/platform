---
"@shivaedev/quality": patch
---

### Fixed

- `boundaries/clock-in-queries` no longer stops with "Maximum call stack size exceeded" when two variables of one name keep the time in the same function.
- `boundaries/clock-in-queries` follows only the called members of a service that is written as `class Codes extends Context.Service<Codes>()("shop/Codes", { make })`, as it already did for `defineService`.
