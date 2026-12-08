---
"@shivaedev/agent-opencode": patch
"@shivaedev/http": minor
"@shivaedev/identity": minor
"@shivaedev/mcp": patch
"@shivaedev/server": minor
---

### Added

- `@shivaedev/http`: `fetchRoute` from `@shivaedev/http/server/fetchRoute.ts` serves a Fetch API handler `(request, client) => Effect<Response>` as a native route. It reads the body through `readBoundedBody`, resolves the client address with `HostClientAddress` from `@shivaedev/http/server/HostClientAddress.ts` (service id `@shivaedev/http/HostClientAddress`), and aborts `request.signal` when the route is interrupted. `clientAddress` and `clientIpHeaderConfig` from `server/clientAddress.ts`, `TrustedProxy`, `proxyAddresses`, `proxyMatches` and `ipAddress` from `server/adapters/trustedProxy.ts`, and `proxyRanges` and `addProxyAddress` from `server/adapters/proxyRanges.ts` live beside it.

### Breaking

- `@shivaedev/server`: import `fetchRoute` from `@shivaedev/http/server/fetchRoute.ts` instead of `@shivaedev/server/fetchRoute.ts`. Its span is now `Http.fetchRoute`.
- `@shivaedev/identity`: import `HostClientAddress` from `@shivaedev/http/server/HostClientAddress.ts` instead of `@shivaedev/identity/server/HostClientAddress.ts`. Its id is now `@shivaedev/http/HostClientAddress`; `appHost` still provides it from its configuration.
- `@shivaedev/identity`: import `clientAddress`, `clientIpHeaderConfig`, `ClientAddress` and `ClientAddressOptions` from `@shivaedev/http/server/clientAddress.ts` instead of `@shivaedev/identity/server/clientAddress.ts`.
- `@shivaedev/identity`: import `TrustedProxy`, `proxyAddresses`, `proxyMatches` and `ipAddress` from `@shivaedev/http/server/adapters/trustedProxy.ts` instead of `@shivaedev/identity/server/adapters/trustedProxy.ts`, and `proxyRanges` and `addProxyAddress` from `@shivaedev/http/server/adapters/proxyRanges.ts` instead of `@shivaedev/identity/server/adapters/proxyRanges.ts`.
- `@shivaedev/identity`: `betterAuthMount` no longer reads `TRUSTED_PROXY` or `AUTH_CLIENT_IP_HEADER` itself. Its routes serve Better Auth through `fetchRoute` and resolve the client address, for session addresses and auth rate limiting, from the host's one `HostClientAddress`, which `appHost` provides from its `trustedProxy` and `AUTH_CLIENT_IP_HEADER`. An auth mount served outside `appHost` provides `HostClientAddress` itself; without it every request uses its connection peer address.
- `@shivaedev/identity`: `mountSettings` from `server/better-auth/mountSettings.ts` reads neither `TRUSTED_PROXY` nor `AUTH_CLIENT_IP_HEADER`, and its result no longer has `clientIpHeader` or `trustedProxy`. Resolve a request's client address through `HostClientAddress` instead.
- `@shivaedev/identity`: auth routes read request bodies within `HttpIncomingMessage.MaxBodySize`, which `appHost` provides from `maxBodySize` or `MAX_BODY_SIZE`, and answer a larger body 413 before Better Auth runs. An auth mount served outside `appHost` provides `MaxBodySize` itself; without it every auth request with a body, such as sign-up and sign-in, is answered 413.

### Changed

- `@shivaedev/identity`: application `databaseHooks` and other work inside an auth request now run under an `Http.fetchRoute` span, a child of the HTTP server span.
- `@shivaedev/mcp`: `betterAuthMcp`'s OAuth authorization server metadata route is served through `fetchRoute`, so it runs under an `Http.fetchRoute` span instead of `Mcp.authorizationMetadata`.

### Fixed

- `@shivaedev/agent-opencode`: the loopback server that answers OpenCode's tool requests serves them through `fetchRoute` and reads each request body within 1 MiB, answering a larger one 413 before the MCP server is built or any tool runs. Before, a body up to the MCP SDK's own 4 MiB cap reached the tool.
