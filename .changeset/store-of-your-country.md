---
"@shivaedev/native": patch
"@shivaedev/test-kits": minor
---

### Added

- `@shivaedev/test-kits`: `fakeStore({ app, country: "DE" })` is an App Store that has the app in that country alone.

### Fixed

- `@shivaedev/native`: On an iPhone, the `storeUpdates` part offers a newer version of an app that is not sold in the United States. It asks the App Store of the country in the phone's language setting.
