---
"@shivaedev/create-app": patch
"@shivaedev/server": minor
---

### Added

- `@shivaedev/server`: The worker brings `UserDirectory`, as the web server does, so a job can look up the address and name of the person it mails. Remove `betterAuthUserDirectory(...)` from the `services` of your `jobs`.

### Fixed

- `@shivaedev/create-app`: `create-app resource` uses the release that made the app, so the new files compile also right after a newer release.
