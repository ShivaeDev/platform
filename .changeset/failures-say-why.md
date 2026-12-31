---
"@shivaedev/jobs": patch
"@shivaedev/server": patch
"@shivaedev/sql": patch
---

### Fixed

- `@shivaedev/server`: Name the refused query and PostgreSQL's hint in logs, traces and on the Errors page, and keep the app's own line there when the stack is long.
- `@shivaedev/server`: Say why a start or a migration failed in a few lines instead of the database driver's stack.
- `@shivaedev/sql`: Name the line of the app that called `readSql` when its query fails.
- `@shivaedev/jobs`: Say that a job hit its deadline, which read "This operation was aborted" before.
- `@shivaedev/jobs`: Log a lost database connection as a warning, so a restart of PostgreSQL no longer mails "Error without a description".
