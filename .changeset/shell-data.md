---
"@shivaedev/react": minor
---

### Added

- `@shivaedev/react`: one client module may declare `shell`, a `queryRoute` whose query the signed-in root route loads before any page renders. `useShellQuery()` from `@shivaedev/react/client/shellQuery.ts` returns its state, typed through the registered `SessionRouter`, and `undefined` for a signed-out visitor. When the shell's first load fails, the `loadFailure` screen shows without the shell, with Retry. Two modules that declare `shell` stop the app where it is built, with an error naming both.
- `@shivaedev/react`: `sessionRoot` takes `modules` and `signedIn`, so a route tree built elsewhere gets the same root, the shell's loader included.
