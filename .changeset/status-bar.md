---
"@shivaedev/native": minor
"@shivaedev/build": minor
"@shivaedev/admin": patch
---

### Added

- `@shivaedev/native`: `safe-area.css` keeps the area behind the phone's status bar in the background color of `<body>`, so a page no longer scrolls through under the clock. Delete your own `body::before` for this. A screen that fills the phone in another color needs a `z-index` of at least 20, and a header sticks to `top-(--safe-top)`.
- `@shivaedev/build`: While you develop an app with a `src/nativeApp.ts`, a window as narrow as a phone shows a clock and leaves the space of a phone's bars, so you see what slides under them.

### Fixed

- `@shivaedev/admin`: The question before a person is deleted stays above the phone's lower bar.
