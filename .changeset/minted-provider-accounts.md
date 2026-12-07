---
"@shivaedev/test-kits": minor
---

### Added

- `@shivaedev/test-kits`: `mintUser` takes `providerAccounts`, and each linked account given to `mintUser` or `signedInUser` may carry `accessToken`, `refreshToken`, `idToken`, their expiry dates and `scopes`. Tokens are stored as Better Auth's OAuth callback stores them, encrypted under `account.encryptOAuthTokens`, so a minted user passes `AuthenticatedUserWithProviderAccounts` and `getAccessToken` returns the token without a real provider sign-in.

### Breaking

- `@shivaedev/test-kits`: `storedProviderAccounts` moved from `identity/adapters/betterAuth.ts` to `identity/adapters/providerAccounts.ts`, beside the provider-account linking it observes. Import it from `@shivaedev/test-kits/identity/adapters/providerAccounts.ts`.
