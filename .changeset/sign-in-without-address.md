---
"@shivaedev/identity": minor
---

### Breaking

- `signIn` of `accountClient` takes no `callbackURL`. Better Auth reloaded the page to go there, and on a phone that could lose the new session before it was stored. Delete the `callbackURL` of your sign-in form and pass `useSessionRecheck()` as its `onSuccess`; the app then goes on to the page the person came for.
