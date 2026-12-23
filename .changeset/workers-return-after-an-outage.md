---
"@shivaedev/sql": patch
"@shivaedev/jobs": patch
---

### Fixed

- `@shivaedev/sql`: with `migrations.release` set, the workers of a process start again by themselves after the database was away. Before, an outage of about a second stopped all jobs of the process until somebody restarted it.
- `@shivaedev/jobs`: the line that workers log when they pause no longer blames another release when the database is away. It reads `Workers paused: another release owns the database, or the database is away`.
