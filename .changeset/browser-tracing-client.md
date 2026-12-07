---
"@shivaedev/build": patch
"@shivaedev/contract": minor
"@shivaedev/react": minor
"@shivaedev/server": minor
---

### Added

- `@shivaedev/react`: `browserTracing(options?)` from `@shivaedev/react/client/adapters/browserTracing.ts` is the client half of `appHost`'s `browserTraces`. It provides Effect's OTLP tracer, which exports JSON to the host's browser trace route. It flushes buffered spans with `keepalive` when the page fires `pagehide` or becomes hidden, and takes an optional `fetch` for DOM stories. Add it with `Atom.runtime.addGlobalLayer(browserTracing())`, and remove a hand-written `OtlpTracer.layer`, `OtlpSerialization.layerJson` and `FetchHttpClient` stack.
- `@shivaedev/contract`: `BROWSER_TRACES_PATH` from `@shivaedev/contract/browserTraces.ts` names the route both halves share.

### Changed

- `@shivaedev/server`: A host with `browserTraces` but no OTLP endpoint now answers the browser trace route with 204 and drops the export, after the same origin and rate checks, instead of serving no route. A client no longer has to gate its tracer on whether the environment exports.

### Fixed

- `@shivaedev/build`: The development server of `appViteConfig` forwards `/_platform` to the application host, so browser error reports and trace exports reach it during development.

### Breaking

- `@shivaedev/server`: `BROWSER_TRACES_PATH` moved from `@shivaedev/server/browserTraceRoute.ts` to `@shivaedev/contract/browserTraces.ts`. Import it from there.
