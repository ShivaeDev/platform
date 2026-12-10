---
"@shivaedev/admin": minor
"@shivaedev/quality": minor
"@shivaedev/create-app": patch
---

### Added

- `@shivaedev/admin`: `useAdminNavigation()` from `@shivaedev/admin/client/adminApp.ts` returns the admin pages the viewer may open, as `AdminNavigation` entries in module order, from anywhere in the app. It reads them from the router the app mounts, so a member screen that links into the admin area no longer imports the area and its generated module list. In an app that mounts no admin area it returns no entries.

### Changed

- `@shivaedev/create-app`: the starter builds its admin area module in `src/client/admin/module.ts`, beside the admin shell, and `src/client/modules.ts` composes it.

### Breaking

- `@shivaedev/admin`: `adminApp({ modules, shell })` returns the admin area's `ClientModule` itself, and `adminArea.useNavigation()` and the `AdminArea` type are removed. To migrate, write `export const adminModule = adminApp({ modules, shell: AdminShell });`, pass `adminModule` where you passed `adminArea.module` (`clientApp([...modules, adminModule])`), and replace each `adminArea.useNavigation()` with `useAdminNavigation()` imported from `@shivaedev/admin/client/adminApp.ts`, dropping the member file's import of the area.
- `@shivaedev/quality`: `imports/admin-paths` no longer treats the file that calls `adminApp` as composition. That file is admin code: keep it under `admin/` and name it `module`, as the starter's `src/client/admin/module.ts`, so a `modules` file may compose it and member code that imports it is reported. To migrate, move `src/client/adminArea.ts` to `src/client/admin/module.ts` and update its import in `src/client/modules.ts`; an area left outside `admin/` reports its admin shell as reached by member code.
