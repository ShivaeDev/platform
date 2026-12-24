---
"@shivaedev/admin": minor
"@shivaedev/contract": minor
"@shivaedev/native": minor
"@shivaedev/react": minor
"@shivaedev/server": minor
"@shivaedev/test-kits": minor
---

### Breaking

- `@shivaedev/native`: A story that provides `PhonePlugins` itself gives its `app` a `getInfo`, and `UpdatePlugins` has no `app` any more. `installedPhone` and `fakePhone` do this for you.

### Added

- `@shivaedev/native`: An iPhone app that is not public yet offers a newer build with "A new version is in TestFlight." and opens TestFlight. It opened an App Store page that did not exist. `newerPage` says `by: "testFlight"` then. `fakeUpdates` of the test kits takes `public: false` for such an app, and `leftFor()` says what the phone opened.
- `@shivaedev/native`: A phone that gets no address for notifications tells the host's error log, with the reason and the build. It wrote only to the phone's own console.
- `@shivaedev/react`: `startWithRetry` from `@shivaedev/react/client/startWithRetry.ts` runs an app whose start can fail, such as `startNative`. After a failure it shows a screen with Try again and starts the app again, so an app needs no loop and no failure screen of its own. It takes your own screen as its second argument.
- `@shivaedev/native`: `share` and `canShare` from `@shivaedev/native/client/share.ts` open the phone's own share sheet, also on Android, whose WebView has no `navigator.share`, and the browser's on the web. A person who closes the sheet causes no failure. Android needs a new store build. Until a phone has it, `canShare()` is `false` there.
- `@shivaedev/admin`: Overview in the admin area lists which phones asked for a newer page in the last 7 days, such as "Android 8, page of 2026-12-24", without naming anybody. Installed apps take part from their next page on, without a store build.

### Changed

- `@shivaedev/react`: Going back in the browser closes an open dialog or sheet first and stays on the page, as the Android app does. It left the page behind the sheet. A dialog that closes on Escape needs no change.
- `@shivaedev/native`: A host at the app's `origin` that starts without a signed update logs an error, so it is on the Errors page. Every other host still logs a warning.
