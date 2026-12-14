---
"@shivaedev/native": minor
"@shivaedev/test-kits": minor
"@shivaedev/quality": patch
"@shivaedev/identity": patch
---

### Added

- `@shivaedev/native`: `shivaedev-native sync --host http://localhost:3000` makes a development build that signs in to a server on your computer and gets its live updates. It is named `Dev <name>`, reaches only `localhost` without encryption, and neither Gradle nor Xcode builds a release of it. `sync` without `--host` returns to the declared origin.
- `@shivaedev/test-kits`: `fakePhone` has `barsBackground()`, the color that Android was last given for the area around the page.

### Changed

- `@shivaedev/native`: `sync` prints `pnpm add --save-catalog` in an application that keeps its versions in a pnpm catalog.
- `@shivaedev/native`: No build of a phone app writes to the device log what the page and its plugins say to each other, because the login is part of it.

### Fixed

- `@shivaedev/native`: The area behind the system bars and the keyboard has the page's own background once the page is there, and follows its theme, instead of keeping the launch screen's color. On Android the launch screen stays until the page has said its color. Run `sync` to get it.
- `@shivaedev/quality`: `code/unused` accepts the packages that `@shivaedev/native` asks an application to list, the plugins of the parts it imports, and a Capacitor plugin with native code alone. It reports a Capacitor plugin that nothing needs also when the Android and iOS projects have been generated.
- `@shivaedev/identity`: Declaring `nativeOrigins` no longer refuses requests to the auth route that carry no session: OAuth clients from other origins register and get their tokens, and login providers that post their answer reach the callback.
