---
"@shivaedev/react": minor
---

### Fixed

- `@shivaedev/react`: `onClick={signOut.dispatch}` type-checks again with the state of `useSignOut()`.

### Breaking

- `@shivaedev/react`: `SessionBoundary` is only a part of `SessionApp` now and takes what `SessionApp` gives it: `identify`, a plain function as `recheck` and a client of your own are gone, and so is the type `SessionBoundaryProps`. An app opens `SessionApp`. A test that rendered `SessionBoundary` renders `SessionApp` with its app, auth and session. `useSessionRecheck()` stays where it is.
