---
"@shivaedev/server": minor
---

### Added

- `development` and `runDevelopment` accept an application without a `worker` entry point, such as one that runs its jobs in the web process. They then start only the server and Vite.
