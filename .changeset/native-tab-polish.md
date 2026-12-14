---
"@shivaedev/native": minor
"@shivaedev/test-kits": minor
---

### Added

- `@shivaedev/native`: `parts.tabBar` takes `badge` and `badgeText` for each theme, the colors of a badge and of the number in it. Without them a badge is red with a white number on both systems.
- `@shivaedev/test-kits`: `fakePhone` has `safeAreaBottom()`, and with `fakeTabBar` an iPhone's page gets iOS 26's safe area, which grows with the bar. `bar()` names the colors of the `badges`, the bar reports its height when the phone turns, and `silences("page")` keeps an iPhone from saying its safe area.

### Changed

- `@shivaedev/native`: `badge: true` is a small dot beside the icon instead of a disc over it, as long as no tab of the bar shows a number.
- `@shivaedev/native`: On Android the tab bar is gone at once when a dialog or a screen without tabs opens, instead of sliding away over it.
- `@shivaedev/test-kits`: `fakeTabBar` reads `badge: true` as `"a dot"`, or as `"an empty badge"` beside a number, instead of `"a mark"`.

### Fixed

- `@shivaedev/native`: On iOS 26 and later the page and an opening dialog no longer jump by the height of the tab bar when a dialog hides the bar or lets it return. Run `sync` to get it. `--safe-bottom` no longer includes the bar there, so content above the bar needs `--safe-bar-bottom`: with `--safe-bottom` its last 49 points lie under the bar.
