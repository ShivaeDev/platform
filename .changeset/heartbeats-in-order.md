---
"@shivaedev/sql": patch
---

### Fixed

- `@shivaedev/sql`: A worker's heartbeat never goes back to an earlier time. In a story that moves the clock it could, and a new release then took over the jobs while the old worker was still busy.
