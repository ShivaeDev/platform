---
"@shivaedev/create-app": minor
"@shivaedev/identity": patch
---

### Added

- `@shivaedev/create-app`: The catalog of a new app names `@better-auth/oauth-provider` at the version of `better-auth`, so `pnpm add` for a connected agent takes the one that fits.

### Changed

- `@shivaedev/create-app`: The start page of a new app without a page of its own greets the signed-in person by name. It offered to sign in again.
- `@shivaedev/identity`: When the database lacks a table or column of the sign-in, the log names the app's own `auth-migration` command. It named one of Better Auth that changes the database past the app's migrations.
