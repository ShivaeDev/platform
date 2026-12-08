---
"@shivaedev/identity": minor
---

### Added

- The session provider in `betterAuthMount`'s `sessions` gives every session a `user.providerAccounts` Effect. It reads Better Auth's `listUserAccounts` with the same credential selection and sign-in policy as the session, and only when a handler yields it, so `authenticatedUserWithProviderAccountsLayer()` works with `...mounted.sessions` and no account lookup of the application's own.

### Breaking

- `betterAuthMount` no longer returns `admittedSessions`. Spread `mounted.sessions` into `SessionPolicy` and delete the `provider: mounted.admittedSessions(getSession, listUserAccounts)` entry and any `adapters/` module that only fed Better Auth's `auth.api` lookups to it; the mount's provider already reads both and applies the sign-in policy and bearer selection.
- `@shivaedev/identity/server/adapters/betterAuthSessions.ts` is removed, with `betterAuthSessions`, `GetSession`, `GetProviderAccounts` and `SessionWithProviderAccounts`. Mount Better Auth with `betterAuthMount` and spread `mounted.sessions` into `SessionPolicy`. A provider other than Better Auth implements `SessionProvider` from `server/session.ts` as an Effect `get(headers)`; for provider accounts, its sessions match `ProviderAccountsSessionShape`.
- `@shivaedev/identity/server/better-auth/adapters/admittedSessions.ts` is removed, and `mountedSessions` from `server/better-auth/adapters/mountedSessions.ts` now takes `(auth, gate, bearerSessions, roles?)`. Use `mounted.sessions` instead of either.
- Import `TrustedOriginsOptions` from `@shivaedev/identity/server/trustedOrigins.ts`, beside `trustedOrigins`, instead of from `server/origin.ts`.
