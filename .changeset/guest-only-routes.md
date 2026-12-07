---
"@shivaedev/react": minor
---

### Added

- `@shivaedev/react`: A route that declares `staticData: { signedOut: true }` is only for signed-out visitors. A signed-in viewer who opens it, or signs in on it, goes on to its `returnTo` search value, or to `/` when there is none or it leaves the app's origin.
