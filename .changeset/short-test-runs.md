---
"@shivaedev/vitest-rerun": patch
---

### Changed

- When a coding agent runs `vitest-rerun`, it reads only about the test files that failed, as it does with `vitest run`. People and CI still see every file.
