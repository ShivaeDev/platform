---
"@shivaedev/test-story": patch
---

### Fixed

- `findText` looks at a page in a fraction of the time. On a page with a long select, each look took a quarter of a second, or two seconds on a busy machine, and a story of live updates could fail because the server of the same process had to wait.
