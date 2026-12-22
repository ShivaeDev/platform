---
"@shivaedev/mcp": minor
---

### Breaking

- `mcpRoutes` no longer takes `allowedOrigins`, and the endpoint refuses every request that names an Origin. Remove the option; clients outside a browser are not affected.
- `betterAuthMcp` no longer returns `authenticate`, and `@shivaedev/mcp/InvalidTokenClaim.ts` is gone. Test token refusals over HTTP and read the claim from the logged warning.

### Fixed

- A bearer token whose header cannot be read, such as `a.b.c`, answers `401` with the sign-in challenge instead of `503`.
