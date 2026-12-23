---
"@shivaedev/access": minor
"@shivaedev/identity": minor
"@shivaedev/server": minor
---

### Breaking

- `@shivaedev/server`: the web server deletes accounts by itself, with the sign-in that `web.ts` mounts, so it knows the tables of every plugin that runs. Delete `services: accountDeletion(auth)` from your registration and the import from `@shivaedev/identity/server/better-auth/accountDeletion.ts`, which is gone. `{ module: Account }` is all that lets people delete their own account, and an app that only has the Users page needs no registration for it. A worker has no `AccountDeletion`.
- `@shivaedev/server`: an app that hands data over before an account goes names the service in the registration: `services: accountDeletion(auth, { handOver: HouseholdHandOver }).pipe(Layer.provide(HouseholdHandOver.layer))` becomes `accountHandOver: HouseholdHandOver, services: HouseholdHandOver.layer`. Several registrations can each name one, and all of them run in the deletion's transaction.
- `@shivaedev/server`: `web` returns the sessions themselves: `sessions: Layer.succeed(SessionPolicy, mounted.sessions)` becomes `sessions: mounted.sessions`. An app that builds its sessions without `betterAuthMount` and lets people delete accounts gives them an `accountDeletion` Layer.
- `@shivaedev/access`: `RoleSet` has `holders` too. Every set that `roleSet` makes has it.
- `@shivaedev/identity`: `accountDeletion` is gone, because the sessions that `betterAuthMount` returns bring the deletion with them. A server without `webHost` takes the `AccountDeletion` Layer from `mounted.sessions.accountDeletion`.
