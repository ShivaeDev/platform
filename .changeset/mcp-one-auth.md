---
"@shivaedev/mcp": minor
---

### Breaking

- `@shivaedev/mcp`: the `@shivaedev/mcp/adapters/bearer.ts` module is gone, with its `bearer` verifier and `JwksSource` type. Call `authenticate(token)` from the result of `betterAuthMcp` instead: it verifies the token like `bearer` did and also resolves the token's current OAuth grant, so a revoked consent, a banned user or a user the sign-in policy refuses returns `Option.none()`. It returns `Option.some({ user })` instead of the token claims, and fails with the same `InvalidTokenClaim` and `AuthUnavailable`. Pass a custom JWKS source as the `jwks` option of `betterAuthMcp`.
