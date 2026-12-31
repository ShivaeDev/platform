---
"@shivaedev/admin": minor
"@shivaedev/client": minor
"@shivaedev/test-kits": minor
---

### Added

- `@shivaedev/admin`: The admin area runs on Effect UI. `adminArea` names its pages and `adminPages` draws them with the menu, and the pages for errors and sessions are ready.
- `@shivaedev/client`: `framed` puts a frame around pages that belong together, such as a menu, and `leadsTo` sends people on from an address. The view of a `queryView` can tell the component around it something with `events`.
- `@shivaedev/test-kits`: `mountedApp` opens an app on Effect UI at an address in the page of a story.

### Fixed

- `@shivaedev/client`: An app on Effect UI that knows who is signed in before its first view sends them on from a page that is not for them. The page stayed empty.
