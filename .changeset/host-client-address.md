---
"@shivaedev/server": minor
"@shivaedev/identity": minor
---

### Breaking

- `@shivaedev/server`: `browserErrorRoute(trustedProxy?, options?)` is now `browserErrorRoute(options?)`, and `browserTraceRoute()` takes no argument. Both read the host's proxy trust and client-IP header from `HostClientAddress`. When you compose them yourself, provide it with `Layer.succeed(HostClientAddress, { trustedProxy })` instead of passing the proxy.

### Added

- `@shivaedev/identity`: `clientIpHeaderConfig` reads `AUTH_CLIENT_IP_HEADER` with its `x-forwarded-for` default, and `ClientAddressOptions` types `clientAddress`'s settings.

### Fixed

- `@shivaedev/server`: `fetchRoute` resolves the client from `AUTH_CLIENT_IP_HEADER`, as Better Auth does. It no longer always uses `x-forwarded-for`. An untrusted peer's configured header is also removed before the handler sees the request.

### Changed

- `@shivaedev/server`: browser error and trace reports are rate limited per client address from the shared resolver. Behind a trusted proxy they now key on `AUTH_CLIENT_IP_HEADER`, which defaults to `x-forwarded-for`, instead of always reading `x-real-ip`. The Railway deployment already sets `AUTH_CLIENT_IP_HEADER=x-real-ip`.
