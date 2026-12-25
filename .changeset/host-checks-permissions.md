---
"@shivaedev/server": patch
"@shivaedev/admin": minor
---

### Fixed

- `@shivaedev/server`: a module or an operation with `middleware: permissionMiddleware(YourPermission)` works without anything in its registration. An app that followed the guide and put `permissionLayer` into its `services` did not compile. Remove `permissionLayer` from your registrations; the host brings the check.

### Breaking

- `@shivaedev/admin`: `adminPages(…).handlers` no longer brings the permission checks of its pages, because the host does. Only a server without `webHost` that calls `adminPages` itself is affected: provide `permissionLayer(YourPermission)` from `@shivaedev/identity/server/permissionLayer.ts` beside the handlers.
