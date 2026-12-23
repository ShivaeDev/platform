---
"@shivaedev/create-app": patch
"@shivaedev/react": minor
"@shivaedev/test-kits": minor
---

### Added

- `@shivaedev/react`: `startClient(<App />)` from `@shivaedev/react/client/start.ts` starts the page, on the web and on a phone. It finds `#root`, keeps the markup that the build wrote into it, and sends the page's traces to the host. A second call, as after a failed start on a phone, replaces what the first one showed. `startClient(<App />, { serviceName: "notes-web" })` names the page in them; without it the name is `browser`. Delete your own `createRoot`, `hydrateRoot` and `RegistryProvider`, and the line `Atom.runtime.addGlobalLayer(browserTracing())`.

### Breaking

- `@shivaedev/react`: `SessionApp` takes the whole `authSession` as `session={auth.session}`, and `recheck` is gone. Delete the `useQuery(auth.session.atom)` and the screen you showed when the check failed; `SessionApp` shows `loadFailure` there, which receives `retry`.
- `@shivaedev/react`: `SessionApp` reports the errors that nothing caught. Delete your `useBrowserErrors()` above it, or each error is reported twice.
- `@shivaedev/test-kits`: `start` of `installedPhone` receives no container, because the page has a `#root` that `startClient` finds. Write `start: (client) => startPhone(client)` instead of `start: (container, client) => startPhone(container, client)`.

### Changed

- `@shivaedev/create-app`: A new app starts its page with `startClient`.
