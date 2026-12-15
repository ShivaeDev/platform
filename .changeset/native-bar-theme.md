---
"@shivaedev/native": patch
"@shivaedev/test-kits": minor
---

### Fixed

- `@shivaedev/native`: from iOS 26 on, the phone's tab bar takes the page's theme instead of the phone's, so a dark page on a phone in light mode gets dark glass and readable tabs, and the other way round. It follows the page when it switches theme, and the page's `prefers-color-scheme` keeps telling the phone's. Run `shivaedev-native sync` to regenerate the iOS project; until then the bar keeps the phone's theme.

### Added

- `@shivaedev/test-kits`: on iOS 26 the fake tab bar's `bar()` says in `colors.glass` whether its glass is `"dark"`, `"light"` or still `"the phone's theme"`, and the fake phone takes the theme that the page gives its tab bar.
