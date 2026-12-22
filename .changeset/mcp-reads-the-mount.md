---
"@shivaedev/mcp": minor
---

### Breaking

- `@shivaedev/mcp`: `betterAuthMcp` takes only `mounted` and `resource`. It reads the roles from the mount, so an app that forgot `roles` no longer hides its permission-gated tools from everybody. It also reads the signing keys from the mount instead of fetching the app's own public address over HTTP. Remove `roles` and `jwks` from the call.
