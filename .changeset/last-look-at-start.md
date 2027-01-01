---
"@shivaedev/client": minor
"@shivaedev/contract": patch
"@shivaedev/server": patch
---

### Added

- `@shivaedev/client`: When somebody who is signed in opens an app on Effect UI again, the page they last saw at that address stands there at once, and the app replaces it with the page of today when it is ready. On a slow phone the page shows after 0.3 seconds instead of 0.8 to 1.5, and the app itself is ready up to 0.2 seconds later than before. Links in it work from the start; buttons and fields wait for the app. It stays on the device for this person and this release until they sign out, and pages that read from an `admin.` contract are never kept. An app changes nothing for it.
