---
"@shivaedev/quality": patch
---

### Changed

- A lint checks its packages in two threads beside the other rules, so a large workspace waits about a third less for a full run. Findings and their order stay the same.
