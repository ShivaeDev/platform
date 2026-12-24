---
"@shivaedev/test-kits": minor
---

### Added

- `host.timePasses(duration)` of `startedHost` moves the story's clock and keeps everybody who is signed in signed in. It needs `auth`.

### Fixed

- The cookie of a minted session has no expiry of its own, so a story's browser keeps it when the clock moves by a month.
