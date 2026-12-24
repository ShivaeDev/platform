---
"@shivaedev/create-app": patch
"@shivaedev/server": patch
---

### Changed

- `@shivaedev/server`: The `seed` command applies the missing migrations before it fills the local database, so `pnpm db:seed` works right after a pull. A database on another machine is refused before anything connects to it.
- `@shivaedev/create-app`: The `index.html` of a new app has a description to fill in, which a shared link to any page shows.

### Fixed

- `@shivaedev/create-app`: The sign-up page of a new app no longer says "Sign in to your app."
