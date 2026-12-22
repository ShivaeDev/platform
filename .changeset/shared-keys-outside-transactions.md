---
"@shivaedev/sql": patch
---

### Fixed

- `invalidateOnCommit` and a declaration's `record()` reach every process outside a transaction too. Before, they refreshed only the process that wrote, so a browser on another process kept showing the old data. Keys recorded with `{ publication: "local" }` still stay in their process.
