---
"@shivaedev/native": patch
"@shivaedev/test-kits": patch
---

### Changed

- `@shivaedev/native`: a tap on the selected tab of the `tabBar` part calls `onSelect` with that tab, on Android and on iOS, so it leads from a screen below the tab back to the tab's own. An app that navigates with its router changes nothing; one that adds a page to the history in `onSelect` by itself has to leave that out when the tab's own screen is open. Run `shivaedev-native sync` to regenerate the Android project; until then Android calls nothing for that tap.
- `@shivaedev/test-kits`: `taps(title)` of the fake tab bar reports a tap on the selected tab on Android too, once the page has asked the phone to watch the bar, as the `tabBar` part does.

### Fixed

- `@shivaedev/native`: the phone's page never zooms, so an iPhone no longer stays zoomed in after the person touches a field whose text is smaller than 16 pixels. `sync` and `updates build` give the page a viewport whose scale is always 1, whatever `index.html` says, so a page update brings this to installed apps as well. The website keeps its own viewport and the browser's zoom.
