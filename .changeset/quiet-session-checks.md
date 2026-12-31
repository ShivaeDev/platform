---
"@shivaedev/identity": patch
---

### Changed

- `@shivaedev/identity`: Sign no token for Better Auth's `set-auth-jwt` header on every session check when the app has the `jwt` plugin. Nothing read it, and a call to the server takes about a quarter less time. Agents get their tokens as before.
