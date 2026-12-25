---
"@shivaedev/react": minor
---

### Breaking

- `signIn` and `signUp` of `makeAuth` read the new session themselves before they answer. Remove the `useSessionRecheck()` that your sign-in and sign-up pages call afterwards. `run` of the two now needs `AtomRegistry`, which every hook of this package gives. An app that calls `accountClient` itself keeps the recheck.

### Fixed

- After the right password the sign-in form stays busy until the person's own page is there. Before, its button was back for a round trip, as if nothing had happened.
