---
"@shivaedev/react": minor
---

### Breaking

- `@shivaedev/react`: `SessionBoundary` is only a part of `SessionApp` now and takes what `SessionApp` gives it: `identify`, a plain function as `recheck` and a client of your own are gone. An app opens `SessionApp` with its `clientApp`. `useSessionRecheck()` stays where it is.
