---
"@shivaedev/access": minor
"@shivaedev/admin": minor
"@shivaedev/build": minor
"@shivaedev/client": minor
"@shivaedev/contract": patch
"@shivaedev/create-app": patch
"@shivaedev/feedback": patch
"@shivaedev/identity": minor
"@shivaedev/kit": minor
"@shivaedev/server": minor
"@shivaedev/table": patch
---

### Added

- `@shivaedev/admin`: On Effect UI the admin area needs no setup. An app whose accounts have roles has the ready pages, and a page at `/admin/…` joins them. A page at the address of a ready one takes its place and draws the ready list with `PeopleList(h)` or `ErrorList(h, { beside })`.
- `@shivaedev/client`: `part("Statistics", { …, who: ReadStatistics })` is a part for only some people. Everybody else gets nothing there, and nothing is read for them. The view of a page or a part may return a list.
- `@shivaedev/kit`: `Figures`, `Facts` and `Timestamp` show numbers, what is known about one thing, and times. `ListItem(h, name)` is a row with buttons.
- `@shivaedev/build`: `pnpm generate` names the file when an admin page or module is missing its permission, has the name or the address of a ready one, or shares its name with another.
- `@shivaedev/server`: The host does not start while an operation asks for a permission that no role lists, and names it.

### Breaking

- `@shivaedev/build`: Every exported `defineModule` is served, on React too. Take your own modules out of `module` and `admin` in your registrations, and delete a registration that then holds nothing. `pnpm generate` names each one.
- `@shivaedev/access`: The permissions of the admin area start with `admin.`, such as `admin.users.read`, and `permission("admin.…")` does not compile. Where you wrote such a name as text, such as `users.read`, add `admin.` before it. Nothing changes where you import `ReadUsers`.
- `@shivaedev/admin`: On Effect UI, take `withAdmin`, `adminContracts` and `adminRoutes` out of `src/client`. `pnpm generate` brings them. `roleNames` is gone: a role is shown by its name as words, so `super_admin` is "Super admin".
- `@shivaedev/identity`: The module of the sessions is called `admin.sessions`.

### Changed

- `@shivaedev/contract`: What a query of an `admin.…` module answers is never kept on the device.
