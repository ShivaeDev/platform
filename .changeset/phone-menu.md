---
"@shivaedev/create-app": minor
---

### Added

- A new app has a `NativeSelect` that looks like its inputs, in `src/client/ui/native-select.tsx`.
- A new app brings an icon and a mark of 1024x1024 pixels in `native/`, so a phone app can be built from the first day.

### Changed

- On a phone, a new app's header is one row with a Menu button, however many pages the app has.
- While a page loads, a new app shows a thin line at the top. The text that stood there pushed the page down and up again.
- The screen story that `create-app resource` writes opens the menu before it follows the link. In an app whose links always stand on the page, delete that line.
