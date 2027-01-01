---
"@shivaedev/client": patch
"@shivaedev/kit": minor
"@shivaedev/native": minor
---

### Added

- `@shivaedev/kit`: `TabBar` is the bottom bar of a phone. It holds links and buttons with an icon, words and perhaps a `Badge`, whose new variant `dot` shows no words.
- `@shivaedev/native`: With the `tabBar` part, the phone draws the `TabBar` of `kit` that stands on a page of Effect UI, and a tap presses the page's own link or button.

### Fixed

- `@shivaedev/client`: A page of Effect UI that starts again after a failed start records each trace once.
- `@shivaedev/native`: An icon with an ellipse, such as `DatabaseIcon`, is drawn whole in the phone's tab bar.
