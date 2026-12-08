---
"@shivaedev/react": minor
---

### Breaking

- `@shivaedev/react`: `sessionRoot` from `@shivaedev/react/client/sessionRoot.ts` no longer takes `modules` and `signedIn`, so it no longer builds a root for a route tree assembled outside `sessionRouter`. `sessionRouter` builds the root route and hands it the signed-in shell's query. To migrate, drop the two options and add the app's routes through its client modules' `routes(root)`, so `sessionRouter` builds the tree.
