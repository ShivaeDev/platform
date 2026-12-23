---
"@shivaedev/quality": patch
---

### Changed

- A lint of a workspace with several packages keeps the library files they share from one package to the next, and no longer reads them again for each. A full run of a large workspace takes about a seventh less time.
