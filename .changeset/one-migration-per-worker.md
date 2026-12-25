---
"@shivaedev/test-sql": patch
---

### Changed

- Server stories run up to a tenth faster: a test worker migrates its database once and copies it for every spec file, instead of migrating again in each file. One database per worker stays on the test server after a run, and the next run drops it.
