---
"@shivaedev/contract": minor
"@shivaedev/react": minor
---

### Breaking

- `@shivaedev/contract`: `keyScope: "session"` is gone from `contract`, `defineModule` and `clientContract`, and `registry` from the options of `makeClient`. Delete both, also where a test gives `makeClient` its `registry`. `SessionBoundary` gives each session a registry of its own, so results never cross accounts.
- `@shivaedev/react`: `ClientAppOptions` is gone. Use `ClientOptions` from `@shivaedev/contract/ClientOptions.ts`.
