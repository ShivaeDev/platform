---
"@shivaedev/admin": patch
"@shivaedev/create-app": patch
"@shivaedev/identity": patch
"@shivaedev/react": minor
---

### Breaking

- `@shivaedev/react`: under `SessionApp` and `sessionRouter`, a page that throws while it renders no longer reaches the application's own error boundary, whether that boundary is around `SessionApp` or inside the `shell`. The page shows the `loadFailure` screen with Retry inside the shell, and links, Back and Forward lead out of it. Migration: delete the boundaries you put around pages, per layout route or in the shell, with their reset and reload code. Move what such a boundary showed into `loadFailure`, which now also receives what a page threw as `error`, or into the route's `errorComponent`, which still receives the error and a `reset` and still wins for its route. Delete error reporting that only such a boundary did. Keep a boundary around `SessionApp` only for errors from the `shell`, `notices` or `loadFailure` components themselves.

### Fixed

- `@shivaedev/admin`: the Users page no longer tells a viewer who cannot assign roles that a permission is missing. It shows each role as text, as before.
- `@shivaedev/admin`: the README names the folder that holds the views' Tailwind classes. An app whose stylesheet has `@source "../../node_modules/@shivaedev/admin/src/client/adapters";` changes it to `@source "../../node_modules/@shivaedev/admin/src/client";`, or the Users, Sessions and Jobs tables keep their narrow layout on wide screens.
- `@shivaedev/create-app`: a generated app's stylesheet reads the classes of the built-in admin views, so their tables use their wide layout on wide screens.
- `@shivaedev/identity`: `UserDirectory.list`, and the admin Users page that reads it, list the first page of users in a database whose user ids are `uuid`.
- `@shivaedev/react`: a page that crashes under `SessionApp` is reported to `POST /_platform/errors` once, and once more when it crashes again after Retry or its own error screen's `reset`. A page that reloads its data while its failure shows no longer sends the same report again.
- `@shivaedev/react`: a page the server refuses while it is open, or that throws `notFound()`, shows the nearest not-found screen instead of an error, also when the app passes no `notFound` or the page has its own `errorComponent`.
