---
"@shivaedev/jobs": patch
---

### Fixed

- `@shivaedev/jobs`: The lines that a worker logs about itself, such as `Worker ready to take jobs`, hide a secret in the log annotations it started under. Before, only the lines of a job did, unless the host masked its logs as the app host does.
