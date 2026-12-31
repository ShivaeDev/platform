---
"@shivaedev/identity": minor
"@shivaedev/mcp": minor
"@shivaedev/server": patch
"@shivaedev/test-kits": patch
---

### Breaking

- `@shivaedev/identity`: `LinkedAccounts` replaces `SessionUserWithProviderAccounts`, and every operation of a signed-in person has it, so `AuthenticatedUserWithProviderAccounts` is gone. `const user = yield* SessionUserWithProviderAccounts; const accounts = yield* user.providerAccounts;` becomes `const accounts = yield* (yield* LinkedAccounts).list;`, a `name` or `email` comes from `SessionUser`, and a module that declared the other middleware drops it.
- `@shivaedev/identity`: A session provider of your own returns `linkedAccounts` beside `user`, no longer `providerAccounts` on it, and its type is `SessionProvider` without a parameter. `authenticatedUserLayer` and `maybeAuthenticatedLayer` have their own files in `@shivaedev/identity/server/`. `recheckEachUpdate` takes the operation and an Effect that answers with what the caller may know now.
- `@shivaedev/mcp`: Tools read a person's accounts from `LinkedAccounts` in place of `SessionUserWithProviderAccounts`.

### Changed

- `@shivaedev/mcp`: What a tool logs carries the `userId` of its caller, as the operations of the app do.
