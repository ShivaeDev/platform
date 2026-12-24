---
"@shivaedev/contract": minor
"@shivaedev/native": minor
"@shivaedev/react": minor
"@shivaedev/test-kits": minor
---

### Added

- An iPhone app that is not public yet offers a newer build with "A new version is in TestFlight." and opens TestFlight. It opened an App Store page that did not exist. `newerPage` says `by: "testFlight"` then. `fakeUpdates` of the test kits takes `public: false` for such an app, and `leftFor()` says what the phone opened.
