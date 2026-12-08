---
"@shivaedev/identity": minor
"@shivaedev/server": patch
---

### Breaking

- `@shivaedev/identity`: `TrustedOriginsOptions.sameOrigin` from `@shivaedev/identity/server/trustedOrigins.ts` is now a boolean and no longer takes `trustedProxy`. Replace `trustedOrigins({ ..., sameOrigin: { trustedProxy } })` or `sameOrigin: {}` with `sameOrigin: true`, and delete the app's own `TRUSTED_PROXY` read that fed it. Same-origin trust now follows the proxy trust of the host's `HostClientAddress`, which `appHost` provides from `TRUSTED_PROXY`, so the forwarded authority is admitted only from that peer. Outside `appHost`, nothing is trusted unless the app provides `HostClientAddress`, so only direct loopback HTTP is admitted.
- `@shivaedev/identity`: `OriginRequest` from `@shivaedev/identity/server/origin.ts` has an optional `trustedProxy`, which `transportOriginRequest` fills from `HostClientAddress`. A custom `OriginPolicy` can read it. `originRequest(headers, rpc, remoteAddress)` takes it as an optional fourth argument.

### Fixed

- `@shivaedev/server`: `appHost` from `@shivaedev/server/appDatabase.ts` provides its `HostClientAddress` to each `/rpc` request, including the WebSocket upgrade, as it already did for application routes. Session resolution at `/rpc` now sees the host's `TRUSTED_PROXY`.
