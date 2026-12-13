---
"@shivaedev/admin": patch
"@shivaedev/create-app": patch
"@shivaedev/identity": patch
"@shivaedev/react": patch
---

### Fixed

- `@shivaedev/admin`: the Users page no longer tells a viewer who cannot assign roles that a permission is missing. It shows each role as text, as before.
- `@shivaedev/admin`: the README names the folder that holds the views' Tailwind classes. An app whose stylesheet has `@source "../../node_modules/@shivaedev/admin/src/client/adapters";` changes it to `@source "../../node_modules/@shivaedev/admin/src/client";`, or the Users, Sessions and Jobs tables keep their narrow layout on wide screens.
- `@shivaedev/create-app`: a generated app's stylesheet reads the classes of the built-in admin views, so their tables use their wide layout on wide screens.
- `@shivaedev/identity`: `UserDirectory.list`, and the admin Users page that reads it, list the first page of users in a database whose user ids are `uuid`.
- `@shivaedev/react`: after a page under `SessionApp` crashes into an error boundary in the app's `shell`, in-app links, Back and Forward open their page instead of leaving the error on screen until a reload. An app can delete the boundaries it added to each layout route for this and keep one in its shell.
- `@shivaedev/react`: a page the server refuses while it is open shows the not-found screen, not the shell's error boundary, also when the app passes no `notFound` or the page has its own `errorComponent`.
