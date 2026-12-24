---
"@shivaedev/contract": minor
"@shivaedev/native": minor
"@shivaedev/react": minor
"@shivaedev/test-kits": minor
---

### Breaking

- A story that provides `PhonePlugins` itself gives its `app` a `getInfo`, and `UpdatePlugins` has no `app` any more. `installedPhone` and `fakePhone` do this for you.

### Added

- An iPhone app that is not public yet offers a newer build with "A new version is in TestFlight." and opens TestFlight. It opened an App Store page that did not exist. `newerPage` says `by: "testFlight"` then. `fakeUpdates` of the test kits takes `public: false` for such an app, and `leftFor()` says what the phone opened.
- A phone that gets no address for notifications tells the host's error log, with the reason and the build. It wrote only to the phone's own console.
- `startWithRetry` from `@shivaedev/react/client/startWithRetry.ts` runs an app whose start can fail, such as `startNative`. After a failure it shows a screen with Try again and starts the app again, so an app needs no loop and no failure screen of its own. It takes your own screen as its second argument.

### Changed

- A host at the app's `origin` that starts without a signed update logs an error, so it is on the Errors page. Every other host still logs a warning.
