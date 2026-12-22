---
"@shivaedev/vitest-rerun": patch
---

### Fixed

- A run with `--coverage` in a workspace with many Vitest projects writes its report several seconds sooner. Vitest repeats its default exclude patterns once per project, and each source file was matched against every copy. The report itself is the same.
