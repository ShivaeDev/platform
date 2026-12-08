---
"@shivaedev/build": minor
---

### Breaking

- `@shivaedev/build`: `buildPlugin` and `appViteConfig` no longer take `serverOnly`; the bundle check ends a chain only at module files, operation files, `server/` folders, Node builtins and `effect/sql`. Migrate by deleting the `serverOnly` option and importing each package listed there only from files under a `server/` folder, so a browser import of it still fails the build at that folder.
