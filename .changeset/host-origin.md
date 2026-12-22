---
"@shivaedev/react": minor
---

### Changed

- `@shivaedev/react`: `hostOrigin()` also answers while a build renders pages, with `http://localhost`. An app's `makeAuth` can give it to `createAuthClient` as `baseURL` in the browser, in an installed app and in the build, and lose its `baseUrl` argument.

### Breaking

- `@shivaedev/react`: `clientCrypto` is gone. Provide `SecureRandom.layerWebCrypto` and `Digest.layerWebCrypto` from `effect/crypto`.
