---
"@shivaedev/identity": minor
"@shivaedev/server": minor
---

### Breaking

- `@shivaedev/identity`: `TrustedOriginsOptions.sameOrigin` from `@shivaedev/identity/server/trustedOrigins.ts` is now `true` and no longer takes `trustedProxy`. Replace `trustedOrigins({ ..., sameOrigin: { trustedProxy } })` or `sameOrigin: {}` with `sameOrigin: true`, and delete the app's own `TRUSTED_PROXY` read that fed it. Same-origin trust now follows the proxy trust of the host's `HostClientAddress`, which `appHost` provides from `TRUSTED_PROXY`, so the forwarded authority is admitted only from that peer. Outside `appHost`, nothing is trusted unless the app provides `HostClientAddress`, so only direct loopback HTTP is admitted.
- `@shivaedev/server`: `hostApplicationRoutes(routes, bodySize)` from `@shivaedev/server/hostApplicationRoutes.ts` no longer takes client-address options or provides `HostClientAddress`; a host composed below `appHost` provides `HostClientAddress` to every route with a global middleware.

### Added

- `@shivaedev/identity`: `OriginRequest` from `@shivaedev/identity/server/origin.ts` has an optional `trustedProxy`, which `transportOriginRequest` fills from `HostClientAddress`, so a custom `OriginPolicy` can read it. `originRequest(headers, rpc, remoteAddress, trustedProxy)` takes it as an optional fourth argument.

### Fixed

- `@shivaedev/server`: `appHost` from `@shivaedev/server/appDatabase.ts` now provides its `HostClientAddress` to the `/rpc` WebSocket upgrade, so a session opened over the socket sees the host's `TRUSTED_PROXY`.
