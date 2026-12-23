---
"@shivaedev/sql": patch
---

### Fixed

- `@shivaedev/sql`: In a story that moves a worker's clock, the worker's heartbeat can no longer fall back to an earlier time. A new release could then take over the jobs while the old worker was still busy.
