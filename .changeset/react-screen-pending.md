---
"@shivaedev/contract": minor
"@shivaedev/react": minor
---

### Breaking

- `@shivaedev/react`: `screenPending` is gone. An app's screen story uses the kit from create-app, `src/test-support/appScreen.tsx`, which knows when the screen has settled.
- `@shivaedev/contract`: `isLiveConnection`, which only `screenPending` used, is gone. Nothing replaces it.
