---
"@shivaedev/mcp": patch
---

### Fixed

- The OAuth discovery documents that `betterAuthMcp` serves, `/.well-known/oauth-protected-resource/<path>` and `/.well-known/oauth-authorization-server/<issuer path>`, now answer with `cache-control: no-store`, so applications no longer add that header themselves.
