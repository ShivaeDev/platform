---
"@shivaedev/identity": minor
"@shivaedev/server": patch
"@shivaedev/push": patch
---

### Breaking

- `@shivaedev/identity`: Remove `Authenticated` and `authenticatedLayer`. Write `AuthenticatedUser` and `authenticatedUserLayer` instead; they provide `Identity` as before, and the signed-in user beside it.

### Changed

- `@shivaedev/server`: `webHost`, and every host that serves sessions, answers for `AuthenticatedUser` itself. An app that also provides `authenticatedUserLayer()` can delete it.
- `@shivaedev/push`: `Phones` is guarded by `AuthenticatedUser`.
