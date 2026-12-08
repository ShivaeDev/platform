---
"@shivaedev/http": minor
"@shivaedev/identity": minor
"@shivaedev/server": minor
---

### Added

- `@shivaedev/http`: `fetchRoute` from `@shivaedev/http/server/fetchRoute.ts` serves a Fetch API handler `(request, client) => Effect<Response>` as a native route. It reads the body through `readBoundedBody`, resolves the client address with `HostClientAddress` from `@shivaedev/http/server/HostClientAddress.ts` (service id `@shivaedev/http/HostClientAddress`), and aborts `request.signal` when the route is interrupted. `clientAddress` and `clientIpHeaderConfig` from `server/clientAddress.ts`, `TrustedProxy`, `proxyAddresses`, `proxyMatches` and `ipAddress` from `server/adapters/trustedProxy.ts`, and `proxyRanges` and `addProxyAddress` from `server/adapters/proxyRanges.ts` live beside it. `DEFAULT_MAX_BODY_SIZE` from `server/boundedBody.ts`, 1 MiB, is the request body limit a host applies when its configuration sets none.

### Breaking

- `@shivaedev/server`: import `fetchRoute` from `@shivaedev/http/server/fetchRoute.ts` instead of `@shivaedev/server/fetchRoute.ts`. Its span is now `Http.fetchRoute`.
- `@shivaedev/server`: import `HostClientAddress` from `@shivaedev/http/server/HostClientAddress.ts` instead of `@shivaedev/server/HostClientAddress.ts`. Its id is now `@shivaedev/http/HostClientAddress`; `appHost` still provides it from its configuration.
- `@shivaedev/identity`: import `clientAddress`, `clientIpHeaderConfig`, `ClientAddress` and `ClientAddressOptions` from `@shivaedev/http/server/clientAddress.ts` instead of `@shivaedev/identity/server/clientAddress.ts`.
- `@shivaedev/identity`: import `TrustedProxy`, `proxyAddresses`, `proxyMatches` and `ipAddress` from `@shivaedev/http/server/adapters/trustedProxy.ts` instead of `@shivaedev/identity/server/adapters/trustedProxy.ts`, and `proxyRanges` and `addProxyAddress` from `@shivaedev/http/server/adapters/proxyRanges.ts` instead of `@shivaedev/identity/server/adapters/proxyRanges.ts`.

### Changed

- `@shivaedev/identity`: `betterAuthMount`'s routes serve Better Auth through `fetchRoute` and read request bodies within `HttpIncomingMessage.MaxBodySize`. When the server sets none, as on an `HttpServer` built outside `appHost`, they allow 1 MiB, the application host's default, and answer a larger body 413 before Better Auth runs; a limit the server sets still applies. The client address stays the mount's own, resolved from its `TRUSTED_PROXY`, client-IP header and `clientIp` preset. Application `databaseHooks` and other work inside an auth request now run under an `Http.fetchRoute` span, a child of the HTTP server span.
