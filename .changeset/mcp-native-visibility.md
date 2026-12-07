---
"@shivaedev/mcp": minor
---

### Breaking

- `mcpRoutes` serves every request from one Effect `McpServer` per endpoint and hides each permission-gated audience with `McpServer.visibility`, instead of building a server per request. Toolkit Layers are now built once when the endpoint starts, not on every request, so their services and resources are shared across requests. Supply the application services a toolkit Layer needs with `Layer.provide` on the toolkit or on `mcpRoutes` rather than `HttpRouter.provideRequest`; request-level tool `dependencies` such as `Identity` and `SessionUser` still come from the current request. Because the audiences share one registry, an endpoint where two audiences register a tool, prompt, resource or resource template under the same name or URI now dies when it starts with `DuplicateRegistration` (from `@shivaedev/mcp/DuplicateRegistration.ts`), naming the registration and both audiences; rename one of them.
