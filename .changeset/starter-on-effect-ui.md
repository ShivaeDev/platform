---
"@shivaedev/create-app": minor
"@shivaedev/admin": patch
---

### Breaking

- `@shivaedev/create-app`: `pnpm create @shivaedev/app` makes an app whose screens are drawn with Effect UI, without React. An app with React screens stays as it is: `update` leaves its screens alone and still brings the server's changes and newer packages.

### Added

- `@shivaedev/create-app`: A page is one file. `create-app resource bookmarks` writes the page with its form, its list and its story, and tells you the line that links it in the menu.

### Fixed

- `@shivaedev/admin`: A `space-y-*` keeps its distance around a component of Effect UI too, such as a `Button` between two cards. The stylesheet that the build adds to an app carries this.
