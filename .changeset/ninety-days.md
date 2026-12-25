---
"@shivaedev/identity": minor
---

### Breaking

- `session.expiresIn` is no longer an option of `defineAuth`, because every app keeps people signed in for the same time. Delete it.

### Changed

- A person stays signed in until they have not opened the app for 90 days, instead of 7, so somebody who comes once a month signs in once. Sessions that are open now get the longer time with their next visit. Signing out, a new password, the end of a session by an admin and a deleted account end a session at once, as before.
