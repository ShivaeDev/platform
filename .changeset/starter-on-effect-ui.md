---
"@shivaedev/create-app": minor
---

### Breaking

- `@shivaedev/create-app`: `pnpm create @shivaedev/app` makes an app whose screens are drawn with Effect UI, without React. An app with React screens stays as it is: `update` leaves its screens alone and still brings the server's changes and newer packages.

### Added

- `@shivaedev/create-app`: A page is one file. `create-app resource bookmarks` writes the page with its form, its list and its story, and tells you the line that links it in the menu.
