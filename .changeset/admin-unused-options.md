---
"@shivaedev/admin": minor
"@shivaedev/react": minor
---

### Breaking

- `@shivaedev/admin`: `page.ts`: `AdminRoute` no longer has `detail`, so `adminPage` routes no longer take it. Delete `detail` from each page's `route`; serve a detail screen inside the page, or give its own React route a `staticData.permission`.
- `@shivaedev/admin`: `matchAdminRoute.ts`: `matchAdminRoute` matches a page by its `path` alone; a location beneath a page's path matches no page.
- `@shivaedev/admin`: `validateAdminRoutes.ts`: `validateAdminRoutes` checks only page paths and no longer fails with `Admin detail path … must be under page path …`.
- `@shivaedev/admin`: `registry.ts`: `adminRegistry` and `mergeAdminRegistries` no longer refuse a detail path outside its page, since no page declares one.
- `@shivaedev/admin`: `server/adminDocuments.ts`: the document guard answers 404 at a location beneath a page's path, as at any unregistered admin path.
- `@shivaedev/admin`: `client/adminPermissionGuard.ts`: the guard adds no page permission at a location beneath a page's path; give such a route its own `staticData.permission`.
- `@shivaedev/admin`: `client/timestampText.ts`: `DateDisplay` is removed and `timestampText(time)` takes no second argument; it writes the time in the runtime's locale and time zone. Drop the argument.
- `@shivaedev/admin`: `client/UsersView.ts`: `UsersViewProps` no longer has `locale`, `timeZone` or `roleLabels`; times show in the browser's locale and time zone, and the role cell and role select show each role's key. Delete the three props.
- `@shivaedev/admin`: `client/SessionsView.ts`: `SessionsViewProps` no longer has `locale` or `timeZone`; times show in the browser's locale and time zone. Delete both props.
- `@shivaedev/admin`: `client/JobsView.ts`: `JobsViewProps` no longer has `locale` or `timeZone`; times show in the browser's locale and time zone. Delete both props.
- `@shivaedev/react`: `client/module.ts`: `AdminNavigation.route` no longer has `detail`. Delete `detail` from client module admin pages.
- `@shivaedev/react`: `client/matchAdminPage.ts`: `matchAdminPage` matches a page by its `route.path` alone, so `SessionApp`'s root route adds no admin page permission at a location beneath a page's path; give such a route its own `staticData.permission`.
