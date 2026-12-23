---
"@shivaedev/create-app": minor
---

### Added

- `@shivaedev/create-app`: In a new app, a person who forgot their password asks for a new link at `/forgot-password`, which the sign-in page links to. A reset link that has expired or was already used says so and leads there.
- `@shivaedev/create-app`: The account page of a new app changes the password. The person stays signed in, and their other devices are signed out.

### Changed

- `@shivaedev/create-app`: The sign-in, sign-up and password forms of a new app use the commands of `accountClient` and one `TextField` with label, input and error. A wrong password shows as a notice.

### Fixed

- `@shivaedev/create-app`: In a new app, the dialog that deletes an account no longer keeps the typed password after it is closed.
