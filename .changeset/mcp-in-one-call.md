---
"@shivaedev/identity": minor
"@shivaedev/mcp": minor
---

### Breaking

- `@shivaedev/mcp`: `betterAuthMcp` takes your tools and returns the whole endpoint. Pass it `audiences`, `name` and `version`, and drop your calls of `betterAuthOauthGrants` and `mcpRoutes`. Its `routes` now hold everything, and its `grants` are the Layer for the `services` of your host. The endpoint is served at the path of `resource`. Write `const mcp = yield* betterAuthMcp({ audiences: [{ tools: noteTools }], mounted, name: "Notes", resource, version: "1" })`, then `routes: Layer.mergeAll(mounted.routes, mcp.routes)` and `services: mcp.grants`.
- `@shivaedev/identity`: `OauthGrants.list(userId)` gives each client's `name` and `connectedAt` with its `clientId` and `scopes`, newest connection first, so a page can show them. It takes no `limit` and `offset` any more.
