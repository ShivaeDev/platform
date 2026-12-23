---
"@shivaedev/admin": minor
"@shivaedev/identity": minor
"@shivaedev/server": minor
"@shivaedev/quality": minor
---

### Breaking

- `@shivaedev/admin`: An admin page is a module and a screen. `adminPage`, `serveAdminPage` and the types `AdminPage` and `ServedAdminPage` are gone, and so is the page file. Name the permission on the module with `middleware: permissionMiddleware(ReadStatistics)`, list the module itself in the registration, as in `admin: [Statistics]`, and move the address and the title into the screen: `adminScreen({ contract: Statistics, path: "/admin/notes", title: "Note statistics" }, (client) => ({ component }))`, where `Statistics` is the generated contract. The fields of `route` are now fields of the page itself, `detail` included. A module that asks for no permission is refused by TypeScript and stops the start of the server.
- `@shivaedev/admin`: `UsersPage`, `JobsPage` and `SessionsPage` hold `contract`, `path` and `title`. Their classes `UsersPermission` and `JobsPermission` are gone; use the permissions `ReadUsers` and `ReadJobs`.
- `@shivaedev/identity`: `permissionMiddleware(UseTools)` takes the permission and makes the check; there is no class and no name to write. Replace `class ToolsPermission extends permissionMiddleware<ToolsPermission>()("app/ToolsPermission", UseTools) {}` with `permissionMiddleware(UseTools)` where the class was used, and `permissionLayer(ToolsPermission)` with `permissionLayer(UseTools)`. A check of `UseTools` and one of `UseTools.any` are different checks. `SessionsPermission` and the file `sessionPermissions.ts` are gone; import `ManageSessions` from `@shivaedev/identity/roles.ts`.
- `@shivaedev/server`: The `admin` part of a registration lists modules, as in `admin: [Users, Jobs, Sessions]`.

### Changed

- `@shivaedev/quality`: `imports/admin-paths` lets a feature's registration name a module of its own `admin/` folder, as in `admin: [Statistics]`.
