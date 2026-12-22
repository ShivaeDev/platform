---
"@shivaedev/mcp": patch
"@shivaedev/test-kits": minor
---

### Added

- `@shivaedev/test-kits`: `aiClient(audiences, person)` from `mcp/aiClient.ts` lets a story call MCP tools as Claude, connected as that person, without a sign-in. `localAiClient(tools)` does it for a local program. When a tool breaks, the answer also has the `cause` that a client is never told. It needs `@shivaedev/mcp`, an optional peer.

### Changed

- `@shivaedev/mcp`: The guide tests a tool through `aiClient`, and `audienceTools.ts` registers a list of audiences on any MCP server.
