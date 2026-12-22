---
"@shivaedev/quality": patch
---

### Changed

- The `ambient-runtime` Biome plugin needs about a quarter of the CPU time it needed. It used to be most of what a Biome lint costs.

### Fixed

- The `ambient-runtime` Biome plugin reports `process?.env` like `process.env`.
