---
"@shivaedev/build": minor
---

### Breaking

- `@shivaedev/build`: `buildPlugin` and `appViteConfig` no longer take `serverOnly`; the bundle check ends a chain only at module files, operation files, `server/` folders, Node builtins and `effect/sql`. Migrate by deleting the `serverOnly` option and importing each package listed there only from files under a `server/` folder, so a browser import of it still fails the build at that folder.
- `@shivaedev/build`: `bundleCheck` from `@shivaedev/build/adapters/bundleCheck.ts` takes one `{ oldFormFolders }` object instead of `(serverOnly, oldFormFolders)`. Migrate `bundleCheck(serverOnly, oldFormFolders)` to `bundleCheck({ oldFormFolders })`, and import the packages that were in `serverOnly` only from files under a `server/` folder.
- `@shivaedev/build`: `ServerCodeOptions` from `@shivaedev/build/serverCode.ts` no longer has `serverOnly`, so `serverCodeIn` no longer ends a chain at a listed package. Migrate by dropping `serverOnly` from the options and importing those packages only from files under a `server/` folder.
