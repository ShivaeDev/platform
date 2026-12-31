---
"@shivaedev/create-app": patch
"@shivaedev/test-kits": minor
---

### Changed

- `@shivaedev/test-kits`: `host.signedIn("alice")` gives the same person every time a story asks for her, so a kit no longer keeps a list of who is signed in. The second call used to fail, because her address was taken.
- `@shivaedev/create-app`: `create-app resource` writes a test kit of 33 lines instead of 86, and two stories about who may read what instead of five.

### Breaking

- `@shivaedev/test-kits`: `openedApp` takes the host's `origin` in place of its `baseUrl`. A host from `startedHost` has both, so only a host of your own needs the field. A page of an app with `behindProxy` is now signed in.
