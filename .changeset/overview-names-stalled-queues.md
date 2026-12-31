---
"@shivaedev/admin": patch
"@shivaedev/jobs": minor
---

### Added

- `@shivaedev/jobs`: Say with `stalled` in `inspection.health` that a job of a queue has been ready for 15 minutes and no worker takes any.

### Fixed

- `@shivaedev/admin`: Name the queues that no worker takes jobs from on the Overview, which said "All jobs are fine." when the worker was dead.
