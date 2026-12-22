---
"@shivaedev/identity": patch
"@shivaedev/server": minor
---

### Changed

- `@shivaedev/identity`: Behind `TRUSTED_PROXY`, the host compares a page's Origin with `X-Forwarded-Proto` and `X-Forwarded-Host` as they are written, so the proxy must pass on the Host that the browser sent, without an added `:443`. A phone app, a listed frontend and a caller without an Origin are no longer refused when these headers are missing or hold more than one value.

### Breaking

- `@shivaedev/server`: `trustedOrigin.ts` is gone. Its `trustedOrigin(origin, trusted)` is `trusted.includes(origin)`.
