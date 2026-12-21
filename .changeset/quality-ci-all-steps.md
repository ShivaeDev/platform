---
"@shivaedev/quality": patch
---

### Changed

- `quality ci` runs every step after one fails, then lists the failed steps with their exit codes and exits 1, so one run shows everything to fix. It stopped at the first failure before.
