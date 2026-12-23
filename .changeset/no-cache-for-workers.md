---
"@shivaedev/vitest-rerun": patch
---

### Fixed

- `@shivaedev/vitest-rerun`: A test run on a fresh checkout no longer warns `Timeout terminating forks worker` after its tests passed. It no longer sets `NODE_COMPILE_CACHE`, because a stopping worker first wrote the empty cache, which takes seconds. A folder that you set yourself is still used.
