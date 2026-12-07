---
"@shivaedev/react": minor
---

### Added

- `SessionApp` and `sessionRouter` take a `signIn` option that names the app's sign-in path, `/sign-in` by default. The signed-out redirect, the return after sign-in and the landing after sign-out all use it. An app that serves sign-in elsewhere passes `signIn="/login"` to `SessionApp` and the same path to `useSignOut`.

### Fixed

- Under `SessionApp`, signing out with `useSignOut` lands on the sign-in path once even when the component that dispatched it has unmounted, which it always has, and on routes open to signed-out visitors as well as guarded ones. Before, the visitor stayed on a public route such as `/` after the session ended. Apps need no change.
