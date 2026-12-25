---
"@shivaedev/identity": minor
"@shivaedev/photos": minor
---

### Added

- `@shivaedev/identity`: `withOptionalIdentity` gives an HTTP route the caller of a `MaybeAuthenticated` operation, which is `None` for a visitor.

### Breaking

- `@shivaedev/photos`: The rule in `photoRoutes` is asked for visitors too, so a public page can show its photos. Read the caller from `OptionalIdentity` in place of `SessionUser`, and answer `false` when it is `None` and the photo is not for everybody. A visitor who may not see a photo gets 404 instead of 401.
