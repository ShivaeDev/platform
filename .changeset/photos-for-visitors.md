---
"@shivaedev/identity": minor
"@shivaedev/photos": minor
---

### Added

- `@shivaedev/identity`: `withOptionalIdentity` gives an HTTP route the caller of a `MaybeAuthenticated` operation, which is `None` for a visitor.
- `@shivaedev/photos`: `photoRoutesForVisitors` asks your rule for visitors too, so a public page can show its photos. `photoRoutes` still shows none to a visitor.

### Changed

- `@shivaedev/photos`: A visitor who asks for a photo gets 404 instead of 401, the same answer as for a photo that does not exist.
