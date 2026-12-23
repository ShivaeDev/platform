---
"@shivaedev/server": patch
"@shivaedev/sql": patch
---

### Fixed

- `@shivaedev/server`: when a route of your own crashes, the log has the reason. `Route defect` carries the `requestId` and route of the request's line, with secrets masked. Before, the log had only the status 500.
- `@shivaedev/server`: an app without admin pages runs without `@shivaedev/admin`, so the install that the README names is enough.
- `@shivaedev/sql`: the message about missing migrations names the command to run, `pnpm migrate`.
