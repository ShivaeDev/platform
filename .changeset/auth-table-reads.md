---
"@shivaedev/quality": patch
---

### Fixed

- `boundaries/auth-sql` also reports a read of an auth table after `trim(…)`, `extract(…)`, `substring(…)` or `overlay(…)`, as in `SELECT trim(name) FROM "user"`. It took that table for a part of the function call.
