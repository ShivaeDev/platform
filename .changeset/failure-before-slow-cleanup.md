---
"@shivaedev/test": patch
---

### Fixed

- `@shivaedev/test`: A test that fails and then runs out of time while it cleans up now reports its own failure next to the timeout. Before, only the timeout was reported.
