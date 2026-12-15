---
"@shivaedev/native": patch
"@shivaedev/test-kits": minor
---

### Fixed

- `@shivaedev/native`: a page update of the `updates` part reopens the route the person was on, with its path, query and hash, instead of the app's start page: after `takePageUpdate` the route on screen, and for an update that starts with the app the route on screen when the person last left it. A link that opens the app still goes to its own screen, and a start without an update opens the start page as before.

### Added

- `@shivaedev/test-kits`: `fakePhone` has `goesToBackground()`, which sends the page `visibilitychange` as the WebView does when the person goes to another app, and `fakeUpdates` has `loadsStartedPage()`, which takes the address back to the start of the page that the plugin started.
