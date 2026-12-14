---
"@shivaedev/native": minor
"@shivaedev/test-kits": minor
---

### Added

- `@shivaedev/native`: The optional part `tabBar` lets the phone draw the app's tabs. The declaration names its colors for the dark and the light theme, and `TabBar` from `@shivaedev/native/client/TabBar.ts` stands around the page's own tabs, which show on the web, in an app without the part and when the phone's bar does not answer. The bar follows the route and the theme, carries badges, and hides behind dialogs, above Android's keyboard and on screens without it. It needs `@capgo/capacitor-native-navigation` and `react`, which are optional peers.
- `@shivaedev/native`: `safe-area.css` defines `--safe-bar-bottom`, the larger of `--safe-bottom` and the phone's tab bar.
- `@shivaedev/test-kits`: `fakeTabBar` fakes the phone's tab bar, and `fakePhone` opens and closes the keyboard, turns the phone and slows its secure storage.

### Fixed

- `@shivaedev/native`: A login that the phone refuses to read is asked for again for three seconds before the app gives it up. A phone whose key storage was busy for more than a quarter of a second lost a good login.
- `@shivaedev/native`: Back no longer stops at a closed dialog or drawer that stays in the page and is `inert`.
