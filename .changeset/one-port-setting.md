---
"@shivaedev/browser-check": minor
"@shivaedev/build": minor
"@shivaedev/create-app": patch
"@shivaedev/environment": minor
---

### Added

- `@shivaedev/build`: Two apps run at once when the second has `PORT=3100` and `PUBLIC_URL=http://127.0.0.1:5273` in its `.env.local`. The dev server takes its port from `PUBLIC_URL`, so links in mails, sign-in and the page agree.
- `@shivaedev/browser-check`: Looks at the address in `PUBLIC_URL` of `.env.local`, so a moved app needs no `--url`.
- `@shivaedev/environment`: `developmentOrigin` is where the dev server listens.

### Breaking

- `@shivaedev/build`: `appViteConfig(plugins, { webPort: 5273 })` is `appViteConfig(plugins)` with `PUBLIC_URL=http://127.0.0.1:5273` in `.env.local`.
