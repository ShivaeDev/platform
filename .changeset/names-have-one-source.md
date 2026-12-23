---
"@shivaedev/identity": minor
---

### Breaking

- `userProfiles`, its `UserProfile` types and `profiles` of `betterAuthMount` are gone; `UserDirectory` is the one place that answers names. Replace `userProfiles(mounted.profiles, ids)` with `(yield* UserDirectory).names(ids)`, with `UserDirectory` from `@shivaedev/identity/server/UserDirectory.ts`. A web server with `sessions`, in an app whose description names `auth: AppAuth` with roles, has it already. Only an app with its own host provides `betterAuthUserDirectory(AppAuth)` from `@shivaedev/identity/server/better-auth/userDirectory.ts`. It needs roles and does not know the picture.
- `UserDirectory.names` answers a `ReadonlyMap` from id to name instead of a list of `{ id, name }`, and takes any `Iterable` of ids, doubled ones too. Read one with `names.get(id)`, and delete the `Map` and the `Set` that you built around it. `AccountName` is gone.
- `authCall` takes only the call. An app's own refusal code from a hook now arrives as `UNKNOWN`, and the error in the failure's `cause` carries the `code` and the `message`. Remove the second argument; `AuthFailureWithCodes` and `AuthFailure.withCodes` go with it.
- `defineAuth` and `betterAuthMount` refuse a `database` in the Better Auth options, because auth always lives in the PostgreSQL that `SqlClient` is connected to. Remove the option.
- A new password from a reset link always ends every session and disconnects every AI client, since a thief may hold one. Remove `emailAndPassword.revokeSessionsOnPasswordReset`.
- Import `SignInPolicy` from `@shivaedev/identity/server/better-auth/signInGate.ts` instead of `server/better-auth/adapters/signInGate.ts`.
