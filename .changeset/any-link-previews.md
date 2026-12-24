---
"@shivaedev/react": patch
"@shivaedev/build": minor
"@shivaedev/quality": patch
"@shivaedev/server": minor
---

### Added

- `@shivaedev/build`: A link to any page of the app shows the app's name, its description and a picture in a chat. The build also draws the icons for a home screen from the SVG in `index.html` and writes a web manifest. An app that names its own keeps them.

### Changed

- `@shivaedev/react`: An address that does not exist shows "Page not found", one sentence and a button to the start page. Delete your own `notFound` page if it says no more.

### Fixed

- `@shivaedev/server`: An address of the app answers a chat that accepts anything with the app's page instead of a 404. Update it together with `@shivaedev/build`.
- `@shivaedev/quality`: `structure/no-barrel` accepts an app's `routing` that names only imported parts, as it accepts an `AppModule`.
