---
"@shivaedev/react": patch
---

### Changed

- `@shivaedev/react`: `sessionRoot` no longer takes `modules` and `signedIn`. `sessionRouter` builds the root route and hands it the signed-in shell's query, and an app adds routes only through its client modules' `routes(root)`.
