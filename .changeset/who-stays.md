---
"@shivaedev/admin": minor
"@shivaedev/identity": minor
---

### Added

- `@shivaedev/admin`: The Overview shows how many of the people who joined in the last 90 days came back 1, 4 and 8 weeks later.

### Breaking

- `@shivaedev/identity`: `UserDirectory.signUpsSince` returns when each person joined, by user id, instead of how many joined. Read `.size` for the number.
