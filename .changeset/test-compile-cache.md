---
"@shivaedev/vitest-rerun": patch
---

### Changed

- A test run keeps Node's compiled code in the system's temporary directory, so its workers and the Node programs that tests start no longer compile Vitest and Effect again. Set `NODE_COMPILE_CACHE` to use another folder, or `NODE_DISABLE_COMPILE_CACHE=1` to turn it off.
