---
"@shivaedev/http": minor
"@shivaedev/photos": patch
"@shivaedev/platform": patch
"@shivaedev/rate-limit": patch
---

### Added

- `@shivaedev/http`: `visitorAddress` says where a call comes from, in an operation as in a route, so a rate limit works for people without an account: `yield* rateLimit({ key: `party.answer:${yield* visitorAddress}`, per: 20, window: "1 hour" })`. With one key for everybody, a single stranger could lock all others out. A household with IPv6 counts as one address.
