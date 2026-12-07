---
"@shivaedev/platform": minor
---

### Added

- Platform depends on `@shivaedev/mcp`, so an application's MCP tools come at the version released with every other piece. An application that lists `@shivaedev/mcp` beside platform removes that entry: a separate pin can lag behind platform and load a second copy of `@shivaedev/errors`, whose failure classes then no longer match across the two copies.
