---
"@shivaedev/quality": patch
---

### Changed

- `@shivaedev/quality`: `boundaries/clock-in-queries` says that a function may read the clock only when it calls `isAhead` itself, and not through a helper.
