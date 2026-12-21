---
"@shivaedev/native": minor
"@shivaedev/test-kits": minor
---

### Added

- `@shivaedev/native`: an app can have an optional `push` part, the phone's side of `@shivaedev/push`. The declaration names a channel and sets of buttons in `parts.push`, and `sync` generates the native code that opens sealed messages on both phones, draws their buttons and answers the host in the background without loading the page. `askForPush` and `pushPermission` from `client/pushPermission.ts` ask the person when the app calls for it and give the registration for the host. Android needs the variable `GOOGLE_SERVICES_FILE`, and `release` refuses a signed app that lacks what push needs. The README lists the setup at Firebase and Apple.
- `@shivaedev/test-kits`: there is `fakePush` for `fakePhone`, which stands in for the phone's notifications in an app's stories.
