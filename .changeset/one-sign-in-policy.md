---
"@shivaedev/identity": minor
---

### Breaking

- `signIn` of `betterAuthMount` takes only `accounts`, which is required; `rule` and `recheckInterval` are gone. Write a rule of your own as an Effect in the mount's `databaseHooks.session.create.before` and fail it with `{ code, message }` to refuse a sign-in. It runs at sign-in only, so revoke the sessions of a person who loses access later.
- `defineAuth` refuses `basePath` at compile time, because every client of the platform reaches auth at `/api/auth`. Remove the option.
- `authQuery` is gone, with `@shivaedev/identity/client/adapters/authQuery.ts`. Use `authSession` to read the session and `authCall` for every other call to the Better Auth client.
- `@shivaedev/identity/server/better-auth/clientIpHeaders.ts` is now `@shivaedev/identity/server/better-auth/setClientAddress.ts`.
- `withBearerSessions`, `hasSessionCookie` and `sessionHeaders` moved from `@shivaedev/identity/server/better-auth/adapters/bearerSessions.ts` to `@shivaedev/identity/server/better-auth/bearerSessions.ts`, and `cookieSessionResponse` to `@shivaedev/identity/server/better-auth/adapters/cookieSessionResponse.ts`.
