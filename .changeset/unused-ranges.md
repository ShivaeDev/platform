---
"@shivaedev/http": minor
"@shivaedev/identity": minor
"@shivaedev/jobs": minor
"@shivaedev/native": patch
---

### Fixed

- `@shivaedev/native`: The log says why it refuses a release that is dated more than a day ahead. The reason used to be empty.

### Breaking

- `@shivaedev/http`: `server/adapters/proxyRanges.ts` is gone. `proxyAddresses` from `server/adapters/trustedProxy.ts` turns the same list into Node's `BlockList`, which matches IPv4-mapped addresses by itself.
- `@shivaedev/identity`: `server/trustedProxyRanges.ts` is gone. Ask `trustedProxyPeer(trustedProxy)` from `server/adapters/local.ts` whether an address is a trusted proxy.
- `@shivaedev/jobs`: `changes` of `PgBossInspection` takes no queue and signals a change in any queue. Read the queue that you watch again after each signal.
