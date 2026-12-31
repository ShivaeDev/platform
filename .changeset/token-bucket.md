---
"@shivaedev/rate-limit": minor
---

### Added

- `rateLimit` and `countAttempt` return `{ left }`, so a page can show how many attempts somebody still has.

### Changed

- A limit is a token bucket that fills evenly. After ten calls at once with `per: 10` and a window of a minute, the next one gets through after six seconds instead of at the end of the minute. The database needs no migration.
