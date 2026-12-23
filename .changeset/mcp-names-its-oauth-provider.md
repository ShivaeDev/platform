---
"@shivaedev/mcp": patch
---

### Fixed

- Quality's `code/unused` accepts `@better-auth/oauth-provider` in an app that imports `@shivaedev/mcp/server/adapters/betterAuth.ts`. The app has to list that package, but with `consentPage` no file of the app imports it any more, so the rule asked to remove it, and removing it stopped the server.
