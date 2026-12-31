---
"@shivaedev/vitest-rerun": patch
---

### Fixed

- A test run in a container ends a second sooner. Vitest's helper process outlived it by a moment, and the run waited for the container to clean that up.
