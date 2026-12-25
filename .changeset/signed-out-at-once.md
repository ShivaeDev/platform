---
"@shivaedev/react": minor
---

### Breaking

- `AuthSession` has an `end` next to `refresh`: it makes the app signed out without asking the server. `authSession` and `makeAuth` give it. A test that builds the `session` of `SessionApp` by hand adds `end: Effect.succeed(null)`.

### Fixed

- After a sign-out the signed-out page is there at once. Before, the app asked the server again who is signed in, and the screen was empty for that round trip, or for as long as the server did not answer.
