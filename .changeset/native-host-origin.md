---
"@shivaedev/contract": minor
"@shivaedev/react": minor
"@shivaedev/server": patch
---

### Added

- `@shivaedev/contract`: `nameHost({ origin, bearerToken })` from `@shivaedev/contract/namedHost.ts` names the host of a page that the host did not serve, such as the bundled page of a native shell, and the credential its requests carry. It refuses anything but an exact `https` origin, or `http` on a loopback host.
- `@shivaedev/contract`: `makeClient` connects to the named host with its credential when it gets no `url` and no `bearerToken`. A client whose `url` is on another host never gets that credential.
- `@shivaedev/react`: `useBrowserErrors`, `SessionApp`'s route error reports and `browserTracing` send to the named host. Without one they send to the page's own origin, as before.
- `@shivaedev/react`: Error reports to a named host on another origin carry its credential and no cookie, so a host with `browserErrors.requireSession` records a signed-in page's errors.
- `@shivaedev/react`: `hostOrigin()` from `@shivaedev/react/client/hostOrigin.ts` returns the named host's origin, or the page's own, for links that leave the app.

### Changed

- `@shivaedev/contract`: A client made outside a page without `url`, `protocol` or a named host now fails when it is first used, with a message that names all three. `makeClient` used to throw `Invalid URL`.

### Fixed

- `@shivaedev/server`: The host's browser error and trace routes accept the origins that the session policy lists in `nativeOrigins`. They answered those origins with 403.
