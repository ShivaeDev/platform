---
"@shivaedev/admin": minor
"@shivaedev/identity": minor
"@shivaedev/server": minor
---

### Fixed

- `@shivaedev/admin`: Somebody whose session ended and who opens a bookmark under `/admin` now gets the sign-in page and then the page of the bookmark, instead of an empty page.

### Breaking

- `@shivaedev/admin`: An address under `/admin` now gets the app's page with 200 like every other address of the app, and the browser shows sign-in, "not found" or the page. `adminDocuments`, the `documents` of `adminPages` and the type `AdminDocuments` are gone. The server still refuses every request of a page to a caller without the page's permission. Delete tests that expect 401, 403 or 404 for a page under `/admin`.
- `@shivaedev/server`: `appHost` has no `admin` option and `appModules` returns no `admin`. Remove `admin: modules.admin` from the host. The types `HostAdmin` and `HostPolicy` are gone; use `HostSessions` for the latter.
- `@shivaedev/identity`: `permissionRoute` is gone. Give the data a contract whose operations carry `permissionMiddleware`.
