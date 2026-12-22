---
"@shivaedev/react": minor
---

### Breaking

- `@shivaedev/react`: `useFirstSettled()` takes no argument and follows the connection `useConnectionStatus()` reads. Call it under `SessionApp`, or under a `ConnectionProvider` with the client `makeClient` returned.
- `@shivaedev/react`: A query route's `useQuery()` and `useLoaderQuery` no longer take `keepPreviousData`. A route already shows its loaded data, so remove the option; `useQuery(atom, { keepPreviousData: true })` stays for a query whose input changes on the page.
- `@shivaedev/react`: A loader of your own that fails with `Forbidden` shows the failure screen. Throw `notFound()` to answer a refusal as a page that does not exist. Query routes and route permissions do so as before.
- `@shivaedev/react`: `signInGuard` and `signInAtRoot` are gone. Use `permissionGuard`, which also sends a signed-out visitor to sign in.
- `@shivaedev/react`: `mountLive` is gone. `SessionApp` and `SessionBoundary` keep the connection open for the whole session. An application with neither calls `useAtomMount(client.runtime)` from `@effect/atom-react` at its root, with the client `makeClient` returned.

### Changed

- `@shivaedev/react`: `loadQuery` answers with the data the query already has, and the page updates when a running read ends. An abandoned load no longer renames its error to `AbortError`.
- `@shivaedev/react`: `browserTracing` sends its last spans when the page becomes hidden, which every browser reports before the page closes, and no longer listens for `pagehide`.
