---
"@shivaedev/mcp": minor
"@shivaedev/server": minor
---

### Added

- `@shivaedev/mcp`: `toolHandlers(toolkit, handlers)` from `@shivaedev/mcp/toolHandlers.ts` returns a toolkit's native handler Layer with each handler behind the same error boundary as RPC handlers. A retryable infrastructure failure answers as `ServiceUnavailable` and anything else undeclared as `InternalServerError`, worded by the application's `BoundaryWording` instead of the failure's own message. Use it in place of `toolkit.toLayer(handlers)`, and declare `ServiceUnavailable` and `InternalServerError` on each tool so clients see that wording; a hand-written wrapper that turned infrastructure failures into `ServiceUnavailable` can go.
- `@shivaedev/server`: the `services` Layer that `appModules` returns now provides the application's `BoundaryWording`, so routes on the same host, such as MCP tools, read the wording given to `appModules` without providing it again.
