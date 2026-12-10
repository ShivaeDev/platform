---
"@shivaedev/admin": minor
"@shivaedev/react": minor
"@shivaedev/server": minor
"@shivaedev/identity": minor
"@shivaedev/quality": patch
"@shivaedev/create-app": patch
---

### Added

- `@shivaedev/admin`: each client module lists its admin screens, `adminScreen(page, (client, connection) => routes)` values, in its `admin` part, and `adminApp({ modules, shell })` from `@shivaedev/admin/client/adminApp.ts` collects them into the application's admin area in the browser: it mounts each page and detail route under the app's shell, guards each with the page's permission, sends `/admin` to the first page the viewer may open and passes the shell `AdminShellProps` with the permitted `pages`, in module order and then each module's list order, and the current `title`. Add `adminArea.module` to `clientApp`; `adminArea.useNavigation()` returns the permitted pages outside the area.
- `@shivaedev/admin`: `serveAdminPage(page, module)` from `@shivaedev/admin/server/serveAdminPage.ts` serves one page from its module, and `adminPages(...served)` from `@shivaedev/admin/server/adminPages.ts` collects served pages into `{ documents, group, handlers, pages }`.
- `@shivaedev/server`: `appHost` takes `admin`, the `admin` part `appModules` returns, and mounts its document guard in front of the application's document routes: a `GET` or `HEAD` under `/admin` needs the matched page's permission, `/admin` and `/admin/` need any page's permission, and an unknown admin path answers an uncacheable 404.
- `@shivaedev/react`: `clientModule(contracts, connect, extensions)` takes a third argument for parts another package declares by merging into the `ModuleExtensions` interface of `@shivaedev/react/client/module.ts`; the module keeps each part's literal type, and a part no package declared does not compile.
- `@shivaedev/identity`: `permissionRoute(...permissions)` admits a caller holding any of the permissions it is given.

### Breaking

- `@shivaedev/admin`: a page has no `id`; its path, which must sit under `/admin/`, is its identity. Remove `id` from every `adminPage` call. A detail route is now `detail: { path, title }`: replace `detail: "/admin/jobs/$id"` with `detail: { path: "/admin/jobs/$id", title: "Job" }`.
- `@shivaedev/admin`: `adminRegistry`, `mergeAdminRegistries` (`registry.ts`), `registerAdmin`, `mergeAdminRegistrations` and `adminPermissionGuard` are removed. In each server registration, replace `admin: registerAdmin(adminRegistry(JobsPage, UsersPage), { jobs: Jobs, users: Users })` with `admin: [serveAdminPage(JobsPage, Jobs), serveAdminPage(UsersPage, Users)]`. A custom host replaces `mergeAdminRegistrations(...)` with `adminPages(...served)` and serves its `group`, `handlers` and `documents`.
- `@shivaedev/admin`: `adminDocuments(pages)` is now a global HTTP middleware that guards whichever route serves the documents, rather than wrapping a document handler; `appHost` mounts it from `admin`. Delete the application's own `adminDocuments(registration, handler)` route and pass `admin: modules.admin` to `appHost` (spreading `modules` does this). `/admin` and `/admin/` now open for a viewer holding any page's permission instead of the first page's.
- `@shivaedev/server`: `AppModule.admin` is a list of `serveAdminPage` results instead of a `registerAdmin` result, and `modules.admin` is `{ documents, pages }` instead of a merged registration. `DuplicateModuleQueue`'s `firstAdminPage` and `secondAdminPage` now carry the page's path instead of its id.
- `@shivaedev/react`: client modules no longer carry admin pages. The client module's `admin` part, `SessionRouting`'s `adminShell`, the `adminPages` route context, `AdminShellProps`, `AdminNavigation` and `matchAdminPage` are removed. Move each module's `admin.routes` into an `adminScreen(Page, (client) => ({ component, detail }))` beside its views and list the screens in the module's `admin` part, `clientModule(contracts, connect, { admin: [screen] })`, instead of returning `admin` from `connect`. Where the app composes its client, build `adminArea = adminApp({ modules, shell: AdminShell })` from `@shivaedev/admin/client/adminApp.ts` over the client module list, add `adminArea.module` to the list passed to `clientApp`, import `AdminShellProps` and `AdminNavigation` from that module, and delete the app's own `/admin` redirect route. A link into the admin area outside it reads `adminArea.useNavigation()` instead of the `adminPages` context.
- `@shivaedev/admin`: every app, Work Apps included, migrates with the steps above: on the server, each module's `admin` becomes its `serveAdminPage` list and the host takes `admin: modules.admin`; in the browser, each client module's `admin` part becomes a list of `adminScreen` values given as `clientModule`'s third argument, and one `adminApp({ modules, shell })` where the app composes its client collects them with the app's shell; an app that generates its module list keeps generating it, because adding or removing a module adds or removes its screens. The starter in `examples/starter` (`src/client/admin/area.ts`, `src/client/admin/foundationModule.tsx`, `src/modules/notes/client/module.tsx`, `src/server/admin/foundationRegistration.ts`) shows the result.

### Changed

- `@shivaedev/quality`: `imports/admin-paths` treats `adminApp`, `adminScreen` and `serveAdminPage` as admin factories in place of `registerAdmin`, and lets a `registration`, `module` or `modules` file import admin screen files (`*Screen`, `screens`) and the admin `area`.
- `@shivaedev/create-app`: the starter serves its admin pages with `serveAdminPage` and builds its admin area with `adminApp` over the generated client modules in `src/client/admin/area.ts`; the notes client module lists its statistics screen and `src/client/admin/foundationModule.tsx` lists the Jobs, Users and Sessions screens.
