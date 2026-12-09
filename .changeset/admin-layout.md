---
"@shivaedev/react": minor
"@shivaedev/create-app": patch
---

### Breaking

- `@shivaedev/react`: A client module's admin pages now route under one admin layout route that `SessionApp` builds, so the application's admin shell stays mounted while the viewer moves between admin pages, across modules too. Move each admin page's route from `routes(root)` into `admin: { pages, routes: (layout) => [...] }` with `getParentRoute: () => layout`, drop the admin shell each page rendered around itself, and pass the shell once as `adminShell` beside `shell` in the session routing. A redirect from `/admin` stays in `routes(root)`.

### Changed

- `@shivaedev/create-app`: The starter's Users, Jobs, Sessions and note statistics pages render under the shared admin layout, and its `AdminShell`, now `src/client/AdminShell.tsx`, reads the page title from the location.
