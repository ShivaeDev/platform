---
"@shivaedev/react": patch
---

### Fixed

- `@shivaedev/react`: `SessionApp`: a viewer whose session the server ended no longer sees the sign-in page inside the signed-in `shell`, with its way to sign out, while the auth owner still reports the old session. In the signed-in tree, a route that declares `staticData: { signedOut: true }` renders without `shell`; a signed-out visitor still sees it inside `shell`.
