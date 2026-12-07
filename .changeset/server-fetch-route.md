---
"@shivaedev/server": minor
"@shivaedev/identity": minor
---

### Added

- `@shivaedev/server`: `fetchRoute(handle)` mounts a Fetch API handler as a native route. The handler receives the Web `Request` with the host's body limit applied, and the client address resolved with the host's `trustedProxy`. Interrupting the route aborts the request's signal.
- `@shivaedev/identity`: `clientAddress({ trustedProxy, clientIpHeader })` from `@shivaedev/identity/server/clientAddress.ts` resolves a request's client address from the transport peer and trusted forwarding headers. It removes forwarding headers that an untrusted peer sent.
