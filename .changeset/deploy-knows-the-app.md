---
"@shivaedev/deploy": minor
---

### Added

- `@shivaedev/deploy`: `webService` brings what every app repeated: `HOST`, the `/health` check with 120 seconds, and tracing without automatic instrumentation. `workerService` brings the tracing, and `databaseService` puts the volume in the database's region, lets it grow online and alerts at 80, 95 and 100 percent usage. Remove these lines from your Railway file; a value you keep still wins, and `tracing: { enabled: false }` keeps a service without traces.

### Fixed

- `@shivaedev/deploy`: A web service gets 90 seconds to stop instead of 75, so jobs that run in the web process keep their full 65 seconds after open requests have ended.
