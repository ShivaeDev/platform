---
"@shivaedev/sql": patch
---

### Changed

- `applyPostgresSettings` compares a declared setting with what `show` prints, or with the bare number. A value in another spelling, such as `jit: "true"` or `work_mem: "4096kB"`, is written again at each start.
