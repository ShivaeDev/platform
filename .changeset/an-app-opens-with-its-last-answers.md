---
"@shivaedev/contract": minor
"@shivaedev/identity": minor
"@shivaedev/react": minor
---

### Breaking

- `@shivaedev/react`: Every app now keeps two things in the browser of a signed-in person, so that the next visit opens at once: who they are (id, name, email address, permissions and when the session ends, never the login itself), and the last 100 answers they saw. Anybody who uses the same browser profile can read them. Signing out removes both; a sign-out on another device removes them once the app is online here again. Delete the lines that turned this on: `persist` from `SessionApp` and `SessionBoundary`, `remember` from `authSession`, your `deviceStorage` Layer, and the `session.signOut(…)` around the sign-out request, which leaves `Atom.fn<void>()(() => account.signOut.run({}))`. An app with a `SessionBoundary` of its own passes it `signOut`.
- `@shivaedev/react`: The session of `authSession` has the user's `id`, `name`, `email`, `emailVerified` and `permissions`, and the session's `id` and `expiresAt`. Read any other field with a query. A test that makes a session by hand gives these fields. A test that wants a storage of its own puts a Layer into the atom `deviceStorage` of `@shivaedev/react/client/deviceStorage.ts`. Drafts always stay in the browser.
- `@shivaedev/identity`: `SessionMemory` uses the browser when nothing else is given, and `browserSessionMemory` is no Layer any more. Delete `Effect.provide(browserSessionMemory)` around `recallSession`, `rememberSession` and `forgetSession`. `forgetSession` also removes the stored answers.
- `@shivaedev/contract`: `QueryStorageProvider` uses the browser when nothing else is given, and `browserQueryStorage` is no Layer any more. Delete the line that provides it.
