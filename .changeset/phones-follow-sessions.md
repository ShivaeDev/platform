---
"@shivaedev/identity": minor
"@shivaedev/push": patch
"@shivaedev/server": patch
---

### Added

- `@shivaedev/identity`: `OpenSessions` tells work that goes on after a request whether somebody is still signed in with the session that asked for it, which `CurrentSession` names. The host provides it to every app with a sign-in.

### Fixed

- `@shivaedev/push`: A phone gets no more notifications once its session has ended anywhere, such as on the Sessions page of the admin area. Phones registered before this version follow at the next start of the app.

### Changed

- `@shivaedev/server`: The workers of an app with `auth` in its description can use `OpenSessions`.
