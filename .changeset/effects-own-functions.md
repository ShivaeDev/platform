---
"@shivaedev/environment": minor
"@shivaedev/http": minor
"@shivaedev/identity": minor
"@shivaedev/create-app": patch
---

### Added

- `@shivaedev/environment`: `loopbackAddress(address)` from `loopbackAddress.ts` says whether an IP address is this machine's own.

### Breaking

- `@shivaedev/http`: `server/adapters/trustedProxy.ts` is now `server/trustedProxy.ts`. `proxyAddresses`, `proxyMatches` and `ipAddress` are gone. Ask `trustedProxyPeer(trustedProxy)` from the new file whether an address is a trusted proxy, and `ipFromString` from `effect/net/NetAddress` whether a text is an address.
- `@shivaedev/identity`: `trustedProxyPeer` moved from `server/adapters/local.ts` to `@shivaedev/http/server/trustedProxy.ts`.

### Fixed

- `@shivaedev/create-app`: An update moves an app from a preview of a library, such as `8.0.0-rc.1`, to its release `8.0.0`.
