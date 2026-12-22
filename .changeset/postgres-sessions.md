---
"@shivaedev/identity": minor
---

### Added

- `@shivaedev/identity/server/better-auth/define.ts` exports `DeclaredOptions`, the Better Auth options an auth declaration accepts, for functions that are generic over them.

### Breaking

- An auth declaration's options no longer accept `session.cookieCache`. Sessions are read from PostgreSQL on every request, so a revoked session is refused at its next one. Delete the line, usually `session: { cookieCache: { enabled: false } }`; Better Auth keeps the cache off without it.
- An auth declaration's options no longer accept `secondaryStorage`, because sessions live in PostgreSQL and nowhere else. Delete the option; people whose sessions were kept only there sign in again.
- A function generic over the declaration's options constrains them with `TOptions extends DeclaredOptions` instead of `Omit<BetterAuthOptions, "secret" | "trustedOrigins">`.
