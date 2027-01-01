---
"@shivaedev/build": patch
"@shivaedev/kit": patch
---

### Fixed

- `@shivaedev/build`: `shivaedev-build generate` removes a list that the app stopped using, such as `src/generated/client/modules.ts` after an app left React. It stayed in existing checkouts before, and the type check failed on its imports.
- `@shivaedev/kit`: The browser takes over the kit's buttons and boxes as the server drew them. `vite build` warned before that `Holder` "doesn't encode as JSON", and the browser then built each of them again.
