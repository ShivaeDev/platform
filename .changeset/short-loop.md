---
"@shivaedev/browser-check": patch
"@shivaedev/build": patch
"@shivaedev/local-postgres": patch
"@shivaedev/quality": patch
"@shivaedev/server": patch
---

### Changed

- `@shivaedev/browser-check`: `browser-check` waits up to eight seconds for an app that is still starting, so you can run it right after `pnpm dev` without a pause.
- `@shivaedev/build`: An open page is back as soon as `pnpm dev` has restarted the server. Before, it asked again after 0.5, 1, 2 and 4 seconds, and each failed try printed a stack.
- `@shivaedev/build`: When the port of `pnpm dev` is taken, it says whether another `pnpm dev` holds it, in which folder, and how to end it.
- `@shivaedev/local-postgres`: When Docker or PostgreSQL does not run, `pnpm dev` and `pnpm db:setup` say so without the long stack.
- `@shivaedev/quality`: `quality fix` looks a second time only at the files it rewrote. In an app with 2,000 files, `pnpm format` after an edit takes 24 seconds in place of 29.
- `@shivaedev/server`: A taken `PORT`, a missing `.env.local` and a seed without its database each say in one line what to do.
