---
"@shivaedev/create-app": minor
"@shivaedev/identity": patch
"@shivaedev/react": minor
---

### Added

- `@shivaedev/create-app`: The catalog of a new app names `@better-auth/oauth-provider` at the version of `better-auth`, so `pnpm add` for a connected agent takes the one that fits.
- `@shivaedev/react`: `useInvited()` from `@shivaedev/react/client/useInvited.ts` says on the sign-in and the sign-up page whether somebody came there with an invitation.

### Changed

- `@shivaedev/create-app`: The start page of a new app without a page of its own greets the signed-in person by name. It offered to sign in again.
- `@shivaedev/create-app`: An enabled button of a new app shows the hand.
- `@shivaedev/create-app`: `startWorker` of a new app's stories takes replacements, as `startHost` does.
- `@shivaedev/create-app`: Somebody who followed an invitation reads that on the sign-in page of a new app.
- `@shivaedev/identity`: When the database lacks a table or column of the sign-in, the log names the app's own `auth-migration` command. It named one of Better Auth that changes the database past the app's migrations.
