# MCP tools on the application host

Use `@shivaedev/mcp` to expose native Effect toolkits through the host's existing `routes`. Applications own tool behavior and the permissions that distinguish their audiences. Identity supplies the caller and checks the same grants used by RPC.

```ts
import { Effect, Layer, Schema } from "effect";
import { McpServer, Tool, Toolkit } from "effect/ai";
import { HttpRouter } from "effect/http";
import { permission } from "@shivaedev/access/permission.ts";
import { InternalServerError, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { Identity } from "@shivaedev/identity/identity.ts";
import { mcpRoutes } from "@shivaedev/mcp/routes.ts";
import { toolHandlers } from "@shivaedev/mcp/toolHandlers.ts";

const ManageTools = permission("admin.tools");
const Caller = Schema.Struct({ id: Schema.String });
const Outage = Schema.Union([ServiceUnavailable, InternalServerError]);
const UserTools = Toolkit.make(Tool.make("whoami", { success: Caller, failure: Outage, dependencies: [Identity] }));
const AdminTools = Toolkit.make(Tool.make("adminIdentity", { success: Caller, failure: Outage, dependencies: [Identity] }));
const userTools = McpServer.toolkit(UserTools).pipe(
	Layer.provide(
		toolHandlers(UserTools, {
			whoami: () => Effect.map(Identity, ({ id }) => ({ id })),
		}),
	),
);
const adminTools = McpServer.toolkit(AdminTools).pipe(
	Layer.provide(
		toolHandlers(AdminTools, {
			adminIdentity: () => Effect.map(Identity, ({ id }) => ({ id })),
		}),
	),
);
const routes = mcpRoutes({
	name: "My app",
	version: "1",
	path: "/mcp",
	resourceMetadataUrl: oauth.resourceMetadataUrl,
	audiences: [{ tools: userTools }, { permission: ManageTools.any, tools: adminTools }],
}).pipe(HttpRouter.provideRequest(oauth.sessions));
```

Grant `ManageTools.any` to the administrator role in the application's `RoleSet`. A signed-in user sees `whoami`; an administrator also sees `adminIdentity`. A user cannot invoke the admin tool by naming it directly, because a native `McpServer.visibility` check on the user's permission hides it from both discovery and dispatch for that request.

Pass `Layer.mergeAll(mounted.routes, oauth.routes, routes)` as the `routes` of the web options, beside the cookie sessions of the app; the MCP routes resolve their OAuth policy from the explicitly provided `oauth.sessions` Layer. `mounted` comes from identity's `betterAuthMount`; `oauth` comes from `betterAuthMcp` in `@shivaedev/mcp/adapters/betterAuth.ts`. The [complete OAuth setup](../../packages/mcp/README.md#connect-oauth-to-identity-and-the-host) includes provider registration, the JWT plugin, roles, discovery routes, login and consent URLs, and the host.

Tools use native `Tool` failure schemas, each declaring `ServiceUnavailable` and `InternalServerError`, and Effect handlers behind `toolHandlers`, which answers an outage with the application's wording. Identity and service requirements remain explicit. The endpoint supports MCP `2026-07-28` over request-scoped Streamable HTTP; clients must support this protocol.
