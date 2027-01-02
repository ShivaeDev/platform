---
"@shivaedev/mcp": minor
"@shivaedev/identity": minor
"@shivaedev/test-kits": minor
---

### Added

- `@shivaedev/mcp`: A tool reads which connected program or personal token is calling from `CallingProgram`, by a stable `id` and its `name`.
- `@shivaedev/identity`: The session that an MCP call brings names the calling program in `program`. An app that brings its own session provider returns it too, or its MCP endpoint answers with an error.
- `@shivaedev/test-kits`: `aiClient` takes the calling program as a third argument, and is Claude without it.
