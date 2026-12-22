---
"@shivaedev/test-kits": minor
---

### Added

- `@shivaedev/test-kits`: `installedPhone` holds an app on a fake phone for a story. It opens the app, ends its page, starts it again after the phone or an update has loaded another page, and gives the screen driver that waits for the phone, the client and the updates. It replaces the container, the scope and the `act` calls that a kit kept around `fakePhone`.
