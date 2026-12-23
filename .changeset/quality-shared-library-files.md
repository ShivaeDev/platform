---
"@shivaedev/quality": patch
---

### Changed

- A lint of a workspace with several packages reads the library files they share once, not again for each package. A full run of a large workspace takes about a fifth less time.
