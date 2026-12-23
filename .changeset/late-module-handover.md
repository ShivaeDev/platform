---
"@shivaedev/sql": patch
---

### Fixed

- `@shivaedev/sql`: During a deployment, the new worker now always waits until the old one has finished its running jobs. It could start too early when several modules of an app have jobs.
