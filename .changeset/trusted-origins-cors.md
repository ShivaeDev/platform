---
"@shivaedev/server": minor
---

### Added

- `trustedOriginsCors({ methods, headers?, exposedHeaders?, maxAge? })` from `@shivaedev/server/trustedOriginsCors.ts` lets an application route answer credentialed CORS for the session policy's `trustedOrigins`, the list the host already uses for RPC and auth. Provide it to the routes that opt in. A trusted origin receives its exact origin and credentials, and its preflight is answered without running the handler. Another origin's preflight receives 403, and its actual request reaches the handler with no CORS headers.
