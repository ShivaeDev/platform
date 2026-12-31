---
"@shivaedev/server": minor
---

### Added

- Every answer of the host sends `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin`, and over https `Strict-Transport-Security` for a year, on the app's own routes too. A route that sets one of them itself keeps its own.
