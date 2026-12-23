---
"@shivaedev/quality": patch
---

### Changed

- A full lint checks its packages in two threads beside the other rules, so a large workspace waits less. Findings and their order stay the same. It needs more memory: a repository with 4200 source files in about 40 packages went from 2.6 GB to 4.4 GB. When that repository's tests run beside the lint, the two together take about 6 GB of a machine with 8 GB.
