---
"@shivaedev/build": minor
"@shivaedev/environment": minor
"@shivaedev/identity": patch
"@shivaedev/server": minor
---

### Added

- `@shivaedev/server`: `PUBLIC_URL=http://<address>:5173 pnpm dev`, with your computer's address in your home network, opens the app on a phone. Everybody in that network can then open it.
- `@shivaedev/server`: Each request that is refused for where it comes from leaves one warning in the log, with its origin and the reason, such as a proxy that `TRUSTED_PROXY` does not name.
- `@shivaedev/build`: With such a `PUBLIC_URL`, Vite listens at that address and tells the app about it.
- `@shivaedev/environment`: `networkOrigin` says whether `PUBLIC_URL` is such an address.

### Changed

- `@shivaedev/identity`: A call to `/rpc` that is refused for where it comes from gets the same problem document as every other refusal, instead of plain text.
