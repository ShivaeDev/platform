---
"@shivaedev/create-app": patch
"@shivaedev/server": minor
---

### Added

- `@shivaedev/server`: The worker brings `UserDirectory`, as the web server does, so a job can look up the address and name of the person it mails. Remove `betterAuthUserDirectory(...)` from the `services` of your `jobs`.

### Fixed

- `@shivaedev/create-app`: The menu of a new app has space between its links and stands above the page's content. It holds Home, Administration, Your account and Sign out beside your modules' links, on every page, and shows only to people who are signed in.
- `@shivaedev/create-app`: `create-app resource` uses the release that made the app, so the new files compile also right after a newer release.
