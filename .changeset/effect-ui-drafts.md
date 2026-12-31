---
"@shivaedev/client": minor
"@shivaedev/form": minor
---

### Added

- `@shivaedev/client`: under `sessionApp`, a visitor's page has the corner for notices too, so its components can use `sends` and forms.
- `@shivaedev/form`: under `sessionApp`, a form on Effect UI keeps typed text on the device for a week. It belongs to the person who typed it and goes when they sign out.

### Fixed

- `@shivaedev/client`: a page on Effect UI that finds nobody signed in removes the answers stored on the device, also when the session ended while no page was open.
