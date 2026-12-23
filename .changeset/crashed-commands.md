---
"@shivaedev/react": patch
---

### Fixed

- `@shivaedev/react`: a command that crashes in the browser is now reported to the server, as a query and a page that crash already are. This includes a command with `silent: true`. A crash on the server is reported by the browser too.
