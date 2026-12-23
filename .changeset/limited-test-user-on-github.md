---
"@shivaedev/test-sql": patch
---

### Fixed

- PostgreSQL tests in a GitHub Actions job also run with a database user who is not a superuser. The Layer then leaves the server's disk settings as they are; before, it failed with `permission denied to set parameter "fsync"`.
