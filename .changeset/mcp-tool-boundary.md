---
"@shivaedev/mcp": minor
"@shivaedev/quality": minor
"@shivaedev/server": minor
---

### Added

- `@shivaedev/mcp`: `toolHandlers(toolkit, handlers)` from `@shivaedev/mcp/toolHandlers.ts` returns a toolkit's native handler Layer with each handler behind the same error boundary as RPC handlers. A retryable infrastructure failure answers as `ServiceUnavailable` and anything else undeclared, defects included, as `InternalServerError`, worded by the application's `BoundaryWording` instead of the failure's own message. Use it in place of `toolkit.toLayer(handlers)`. Every tool's failure schema must include both `ServiceUnavailable` and `InternalServerError`, as in `failure: Schema.Union([YourError, ServiceUnavailable, InternalServerError])`; `toolHandlers` does not compile for a tool that leaves either out. A hand-written wrapper that turned infrastructure failures into `ServiceUnavailable` can go.
- `@shivaedev/quality`: `effect/tool-handlers` reports an `effect/ai` toolkit's native `toLayer` outside the files its `owners` option names, and points to `toolHandlers` from `@shivaedev/mcp/toolHandlers.ts`.
- `@shivaedev/server`: the `services` Layer that `appModules` returns now provides the application's `BoundaryWording`, so routes on the same host, such as MCP tools, read the wording given to `appModules` without providing it again.
