---
"@shivaedev/client": minor
"@shivaedev/native": minor
---

### Added

- `@shivaedev/client`: `sessionApp` takes `parts`, through which a package keeps queries loaded for whoever is signed in and acts before they sign out. `openWithRetry` runs an app whose start can fail and offers the person another try, and `messageRoot` is the place for a message of your own.
- `@shivaedev/native`: An app on Effect UI runs on the phone. `phonesPart` registers the phone for notifications, and a link that opens the app reaches Effect UI's router.
