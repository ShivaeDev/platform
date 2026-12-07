---
"@shivaedev/react": minor
---

### Added

- `@shivaedev/react`: a client module route that declares `staticData: { marketing: true }` is a marketing page: public whether or not a session exists, rendered without `SessionApp`'s `shell`. A marketing route at `/` is the signed-out home; a signed-in viewer at `/` gets the app's own home, `home` or a module route at `/`, and the marketing home when the app has neither. A marketing route that also declares `signedIn` or `permission` stops the router at construction with an error naming its path.
- `@shivaedev/react`: `useLeaveSession()` from `@shivaedev/react/client/adapters/useSignOut.ts` marks a session that ends another way, such as an account deletion, so the signed-out app lands it on `/` as a sign-out, with nothing to return to.

### Breaking

- `@shivaedev/react`: `useSignOut(action)` takes no options, and a sign-out under `SessionApp` lands on `/` instead of the `signIn` path. Remove the `{ signIn }` argument at each call. Declare a marketing route at `/` for a public page to land on; an app whose `/` needs a session still sends the visitor on to its `signIn` path, with nothing to return to. Outside `SessionApp`, the hook navigates to `/` after a successful sign-out. `SessionApp`'s `signIn` and the router's `redirects.signedOut` keep sending signed-out visitors of signed-in routes to sign-in with `returnTo`, unchanged. An account deletion that navigated to sign-in itself calls `useLeaveSession()` and then its session check instead.
