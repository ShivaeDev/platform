---
"@shivaedev/admin": minor
"@shivaedev/react": minor
"@shivaedev/server": minor
"@shivaedev/identity": minor
"@shivaedev/quality": patch
"@shivaedev/create-app": patch
---

### Added

- `@shivaedev/admin`: `adminApp({ screens, shell })` from `@shivaedev/admin/client/adminApp.ts` builds the application's admin area in the browser from one list of `adminScreen(page, (client, connection) => routes)` entries: it mounts each page and detail route under the app's shell, guards each with the page's permission, sends `/admin` to the first page the viewer may open and passes the shell `AdminShellProps` with the permitted `pages`, in list order, and the current `title`. Add `adminArea.module` to `clientApp`; `adminArea.useNavigation()` returns the permitted pages outside the area.
- `@shivaedev/admin`: `serveAdminPage(page, module)` from `@shivaedev/admin/server/serveAdminPage.ts` serves one page from its module, and `adminPages(...served)` from `@shivaedev/admin/server/adminPages.ts` collects served pages into `{ documents, group, handlers, pages }`.
- `@shivaedev/server`: `appHost` takes `admin`, the `admin` part `appModules` returns, and mounts its document guard in front of the application's document routes: a `GET` or `HEAD` under `/admin` needs the matched page's permission, `/admin` and `/admin/` need any page's permission, and an unknown admin path answers an uncacheable 404.
- `@shivaedev/identity`: `permissionRoute(...permissions)` admits a caller holding any of the permissions it is given.

### Breaking

- `@shivaedev/admin`: a page has no `id`; its path, which must sit under `/admin/`, is its identity. Remove `id` from every `adminPage` call. A detail route is now `detail: { path, title }`: replace `detail: "/admin/jobs/$id"` with `detail: { path: "/admin/jobs/$id", title: "Job" }`.
- `@shivaedev/admin`: `adminRegistry`, `mergeAdminRegistries` (`registry.ts`), `registerAdmin`, `mergeAdminRegistrations` and `adminPermissionGuard` are removed. In each server registration, replace `admin: registerAdmin(adminRegistry(JobsPage, UsersPage), { jobs: Jobs, users: Users })` with `admin: [serveAdminPage(JobsPage, Jobs), serveAdminPage(UsersPage, Users)]`. A custom host replaces `mergeAdminRegistrations(...)` with `adminPages(...served)` and serves its `group`, `handlers` and `documents`.
- `@shivaedev/admin`: `adminDocuments(pages)` is now a global HTTP middleware that guards whichever route serves the documents, rather than wrapping a document handler; `appHost` mounts it from `admin`. Delete the application's own `adminDocuments(registration, handler)` route and pass `admin: modules.admin` to `appHost` (spreading `modules` does this). `/admin` and `/admin/` now open for a viewer holding any page's permission instead of the first page's.
- `@shivaedev/server`: `AppModule.admin` is a list of `serveAdminPage` results instead of a `registerAdmin` result, and `modules.admin` is `{ documents, pages }` instead of a merged registration. `DuplicateModuleQueue`'s `firstAdminPage` and `secondAdminPage` now carry the page's path instead of its id.
- `@shivaedev/react`: client modules no longer carry admin pages. The client module's `admin` part, `SessionRouting`'s `adminShell`, the `adminPages` route context, `AdminShellProps`, `AdminNavigation` and `matchAdminPage` are removed. Move each module's `admin.routes` into an `adminScreen(Page, (client) => ({ component, detail }))` beside its views, list every screen in one `adminApp({ screens, shell: AdminShell })` from `@shivaedev/admin/client/adminApp.ts`, add its `module` to the list passed to `clientApp`, import `AdminShellProps` and `AdminNavigation` from that module, and delete the app's own `/admin` redirect route. A link into the admin area outside it reads `adminArea.useNavigation()` instead of the `adminPages` context.
- `@shivaedev/admin`: every app, Work Apps included, migrates with the steps above: on the server, each module's `admin` becomes its `serveAdminPage` list and the host takes `admin: modules.admin`; in the browser, each client module's `admin` part becomes an exported `adminScreen`, and one `adminApp` in the app's client lists them in navigation order with the app's shell. The starter in `examples/starter` (`src/client/admin/area.ts`, `src/client/admin/screens.tsx`, `src/modules/notes/client/admin/statisticsScreen.tsx`, `src/server/admin/foundationRegistration.ts`) shows the result.

### Changed

- `@shivaedev/quality`: `imports/admin-paths` treats `adminApp`, `adminScreen` and `serveAdminPage` as admin factories in place of `registerAdmin`.
- `@shivaedev/create-app`: the starter serves its admin pages with `serveAdminPage` and builds its admin area with one `adminApp` in `src/client/admin/area.ts`; its notes statistics screen is `src/modules/notes/client/admin/statisticsScreen.tsx`.
