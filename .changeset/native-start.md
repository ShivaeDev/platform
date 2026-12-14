---
"@shivaedev/build": patch
"@shivaedev/identity": patch
"@shivaedev/native": minor
"@shivaedev/react": minor
"@shivaedev/test-kits": minor
"@shivaedev/test-story": minor
---

### Added

- `@shivaedev/native`: `startNative(app, render)` from `@shivaedev/native/client/startNative.ts` starts the application in the installed app. It names the host, keeps the login in the phone's secure storage, rechecks the session and live data when the person returns, opens the links the declaration names, answers Android's back gesture and gives the system bars the page's theme. A failed start is a typed `NativeStartFailed`.
- `@shivaedev/native`: `@shivaedev/native/safe-area.css` defines `--safe-top`, `--safe-right`, `--safe-bottom` and `--safe-left`.
- `@shivaedev/test-kits`: `fakePhone` from `@shivaedev/test-kits/native/adapters/fakePhone.ts` runs an application's phone entry in a story with only the phone's plugins faked. It needs `@shivaedev/native` and the Capacitor packages, which are optional peers.
- `@shivaedev/test-story`: `domHistoryIndex()` from `@shivaedev/test-story/server/adapters/domHistoryIndex.ts` says how many entries the document's history holds before the current one.

### Changed

- `@shivaedev/build`: `vite build --mode native` prerenders no marketing pages, because the installed app opens its bundled `index.html`.
- `@shivaedev/native`: The iOS project's deployment target is 16.4 instead of 15.0, the first iOS whose WebView can parse the page.

### Breaking

- `@shivaedev/react`: In an installed app, which is a page whose named host is another origin than its own, a signed-out visitor at `/` goes to `/sign-in` instead of to the marketing home. Give a page that explains the app a path of its own, such as `/about`.

### Fixed

- `@shivaedev/identity`: `sessionCredentialPlugin` clears no stored credential when a session check carried none. Such a check could wipe a sign-in saved while a slow storage was still clearing, and a login that a locked iPhone reads as missing.
- `@shivaedev/react`: Signing in on a page with the `capacitor:` scheme, which an installed app has on iOS, returns to the page that asked for the sign-in. It always went to `/`.
