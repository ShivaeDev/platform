---
"@shivaedev/native": patch
"@shivaedev/test-kits": patch
---

### Fixed

- `@shivaedev/native`: On Android, back on a page that a link opened while the app ran goes to the page before it. Android's WebView counts no page that the app left without a tap, so back used to leave the app there; it now also asks the page's own history.

### Changed

- `@shivaedev/test-kits`: `pressesBack()` of `fakePhone` hands the app Android's view of the history, which leaves out a page that a link left, and the fake phone answers the page's own history as the WebView does.
