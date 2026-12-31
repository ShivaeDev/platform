---
"@shivaedev/build": patch
---

### Changed

- `shivaedev-build generate` names only the files that changed and counts the rest. A failed run prints each problem once.
- The build warns about a large chunk from 1,000 kB on. The libraries of a new app alone passed Vite's limit of 500 kB.
