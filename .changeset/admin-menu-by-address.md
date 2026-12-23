---
"@shivaedev/admin": minor
"@shivaedev/build": minor
"@shivaedev/react": minor
---

### Added

- `@shivaedev/build`: `pnpm generate` finds every exported `adminScreen(...)` outside server code and writes the list to `src/generated/client/adminScreens.ts`. It refuses one in a `server/` folder.

### Breaking

- `@shivaedev/admin`: The admin menu is in the order of the pages' addresses, no longer in the order of the features, and `/admin` opens the first page of it that the person may see.
- `@shivaedev/admin`: `adminApp` takes `screens` in place of `modules`. Pass it `adminScreens` from `#generated/client/adminScreens.ts`, and export every `adminScreen(...)`.
- `@shivaedev/react`: `clientModule` takes no third argument, and `ModuleExtensions` is gone. Remove `{ admin: [...] }` from your client modules, and delete a client module that did nothing else.
