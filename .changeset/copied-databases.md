---
"@shivaedev/test-sql": patch
---

### Changed

- `@shivaedev/test-sql`: Copy a story's database as files instead of through PostgreSQL's log. With several test workers a copy takes about half as long, and an app with 634 tests ran its suite in 152 instead of 171 seconds.
