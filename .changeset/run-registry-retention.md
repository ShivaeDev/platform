---
"@shivaedev/agent": minor
---

### Added

- `@shivaedev/agent`: `makeRunRegistry` accepts `capacity` (default 10,000) and `timeToLive` (default 24 hours) to bound how many attempts it remembers and for how long.

### Changed

- `@shivaedev/agent`: the run registry no longer grows for the life of the process. An attempt's claim and evidence expire together; afterwards `claim` accepts the operation again and `reconcile` reports it as uncertain. An open run is always refused.
