---
"@shivaedev/mcp": minor
"@shivaedev/quality": patch
---

### Breaking

- `@shivaedev/mcp`: `mcpTools(toolkit, handlers)` from `@shivaedev/mcp/mcpTools.ts` replaces `toolHandlers`. It registers the tools too, and takes the services that the handlers use from their types. Write `mcpTools(NoteTools, handlers)` for `McpServer.toolkit(NoteTools).pipe(Layer.provide(toolHandlers(NoteTools, handlers)))`, and delete `dependencies` from each `Tool.make` that only MCP serves. Handlers that an Effect builds go through `Layer.unwrap`.

### Changed

- `@shivaedev/quality`: the message about handlers built with the native `toLayer` names `mcpTools`.
