---
"@shivaedev/admin": minor
"@shivaedev/quality": minor
"@shivaedev/create-app": patch
---

### Fixed

- `@shivaedev/admin`: `adminArea.module` from `adminApp` is a `ClientModule` with no shell query, so adding it to `clientApp` keeps the type of the app's own shell query, and `useShellQuery()` no longer falls back to the generic `ShellQuery`.
- `@shivaedev/admin`: each admin page path and detail path is its own route in the router's tree, so a typed link to an admin page asks only for its own path's params: `<Link to="/admin/spaces">` no longer requires `params: { spaceId }` because another page has the detail `/admin/spaces/$spaceId`.

### Changed

- `@shivaedev/create-app`: the starter builds its admin area in `src/client/adminArea.ts`, outside `admin/`, so the app's own navigation can import it under `imports/admin-paths`.

### Breaking

- `@shivaedev/quality`: `imports/admin-paths` recognizes the admin area by its `adminApp` call instead of an `admin/area` file name. The file that calls `adminApp` may import admin files such as the admin shell, and member code such as the app's navigation may import that file to read `adminArea.useNavigation()`; a composition file no longer reaches an admin file named `area`. To migrate, move the area out of `admin/` as the starter moved `src/client/admin/area.ts` to `src/client/adminArea.ts`, and import it from `#client/adminArea.ts` in `src/client/modules.ts` and wherever the app links into the admin area.
