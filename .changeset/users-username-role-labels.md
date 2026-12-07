---
"@shivaedev/identity": minor
"@shivaedev/admin": minor
---

### Added

- `@shivaedev/identity`: `DirectoryUser` carries an optional `username` when the application's Better Auth options include the `username` plugin, in the spelling the user chose. `UserDirectory.list` returns it for users who have one.
- `@shivaedev/admin`: `UsersView` shows a user's username under their name, and takes `roleLabels`, a partial record of display names per role, in the role cell and the role select. A role without a label shows its key.
