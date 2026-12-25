---
"@shivaedev/admin": patch
"@shivaedev/identity": minor
---

### Breaking

- `@shivaedev/identity`: `UserDirectory.list` answers the newest person first, and its `cursor` and `next` are a `UserCursor` from `@shivaedev/identity/users.ts` in place of a string. A loop that hands `next` back as `cursor` only changes the type of its variable.

### Fixed

- `@shivaedev/admin`: The People page of the admin area shows whoever joined last at the top.
- `@shivaedev/admin`: A failure with a long name no longer makes the Overview wider than a phone, and its name stands there once.
