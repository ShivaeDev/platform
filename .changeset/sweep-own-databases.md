---
"@shivaedev/test-sql": patch
---

### Changed

- `@shivaedev/test-sql`: Startup no longer sweeps `effect_test_<id>` databases in the naming format that old versions used. Drop such a database by hand if a server still has one.

### Fixed

- `@shivaedev/test-sql`: A worker whose role may not drop the databases that another role's exited worker left starts beside them. It failed with SQLSTATE `42501`, at random, when a worker of another role exited just before.
