---
"@shivaedev/native": patch
"@shivaedev/test-kits": minor
"@shivaedev/test-story": minor
---

### Added

- `@shivaedev/test-story`: `domHistoryAddresses()` returns the addresses of the document's history entries before the current one.
- `@shivaedev/test-kits`: `fakeUpdates(...).refusesRestarts(true)` lets the phone refuse to start a page it holds, and a `FakePart`'s `layer` also gets the WebView's history.

### Changed

- `@shivaedev/test-kits`: `fakeUpdates(...).loadsStartedPage()` changes the history as the updater's plugin does: it adds the start address as a new entry unless the current entry already has it, and on Android it clears the entries before the current one first.

### Fixed

- `@shivaedev/native`: a restart into a page update reopens the screen the person is on when they restart. Until now it reopened the one on screen when the download had finished.
- `@shivaedev/native`: back after a restart into a page update goes to the screen before. Until now the first back showed the same screen again, and on Android the next one left the app.
- `@shivaedev/native`: a page that loads again by itself and starts a waiting update stays on its own screen. Until now it went to the one on which the person had last left the app, or to the link that had launched it.
