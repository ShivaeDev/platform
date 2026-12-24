---
"@shivaedev/test-story": patch
---

### Fixed

- `withControlledDate` gives whole milliseconds, as JavaScript's `Date` does. After a jittered wait the story's clock stands at a fraction of a millisecond, and then a session check or a database call inside the story failed with `AuthUnavailable` or `cannot be converted to a BigInt`.
