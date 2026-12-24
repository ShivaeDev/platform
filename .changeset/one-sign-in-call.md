---
"@shivaedev/react": minor
"@shivaedev/identity": minor
---

### Added

- `@shivaedev/react`: `makeAuth()` from `@shivaedev/react/client/adapters/makeAuth.ts` makes the session, the account actions and Better Auth's client in one call. It takes `plugins`, the `credential` of an installed app and, for a story, a `fetch`. Delete `src/client/adapters/auth.ts` and import `makeAuth`, `Auth` and `AuthActions` from there; `Register.session` is `RememberedSession` from `@shivaedev/identity/client/SessionMemory.ts`. An app with a sign-in of its own, such as GitHub, keeps that action and takes `client` and `session` from the call.
- `@shivaedev/identity`: `UserDirectory` has `addresses(ids)`, which answers the email addresses of those people by id. Guests and people who left are not in it. Delete a loop that walks the whole list of accounts to find a few addresses.
