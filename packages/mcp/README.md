# @shivaedev/mcp

Let AI clients act on application data through native Effect toolkits. Mount them on your application host with the same identity and permissions as your contracts, or serve them locally over stdio.

## Tools for each audience

A signed-in user discovers user tools. An administrator also discovers admin tools. A plain user cannot call a hidden admin tool by guessing its name.

```ts
const routes = mcpRoutes({
	name: "My app",
	version: "1",
	path: "/mcp",
	resourceMetadataUrl: oauth.resourceMetadataUrl,
	audiences: [{ tools: userTools }, { permission: ManageTools.any, tools: adminTools }],
});
```

## Using it

Each request authenticates through identity's session policy. The endpoint registers every audience once with Effect's `McpServer` and gates each audience that names a permission with `McpServer.visibility`, which checks the current request's `SessionUser`: a caller without that permission neither lists its tools nor reaches them by name. Handlers receive `Identity` and `SessionUser` from the current request. A shared application Layer never retains a caller's identity. The audiences share one registry, so each tool, prompt, resource and resource template needs a name or URI unique across the endpoint's audiences: an endpoint where two audiences register the same one dies when it starts with `DuplicateRegistration` from `@shivaedev/mcp/DuplicateRegistration.ts`, naming the registration and both audiences.

### Declare native tools and handlers

Use `Tool` and `Toolkit` from `effect/ai`. Declare handler dependencies and failure schemas on the tool, just as contracts declare dependencies and typed failures. Implement the handlers with `toolHandlers(toolkit, handlers)` from `@shivaedev/mcp/toolHandlers.ts` in place of `toolkit.toLayer(handlers)`: it returns the same native handler Layer, with each handler behind the error boundary that RPC handlers use.

```ts
import { Effect, Layer, Schema } from "effect";
import { McpServer, Tool, Toolkit } from "effect/ai";
import { permission } from "@shivaedev/access/permission.ts";
import { role } from "@shivaedev/access/role.ts";
import { roleSet } from "@shivaedev/access/roleSet.ts";
import { InternalServerError, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { Identity } from "@shivaedev/identity/identity.ts";
import { toolHandlers } from "@shivaedev/mcp/toolHandlers.ts";

const ManageTools = permission("admin.tools");
const Roles = roleSet(role("user", []), role("admin", [ManageTools.any]));
const Caller = Schema.Struct({ id: Schema.String });
const Outage = Schema.Union([ServiceUnavailable, InternalServerError]);
const UserTools = Toolkit.make(
	Tool.make("whoami", {
		success: Caller,
		failure: Outage,
		dependencies: [Identity],
	}),
);
const AdminTools = Toolkit.make(
	Tool.make("adminIdentity", {
		success: Caller,
		failure: Outage,
		dependencies: [Identity],
	}),
);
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
```

A handler that provides a request-scoped `defineService` Layer declares that service's requirements through the tuple the service was defined with, as in `dependencies: [Identity, ...NOTES_REQUIREMENTS]`; the [service README](https://github.com/ShivaeDev/platform/blob/main/packages/service/README.md#provide-a-service-inside-a-handler) shows the definition and the handler.

Application roles and grants come from `@shivaedev/access`; identity resolves the current stored role and checks those grants. An audience without a permission is available to every signed-in caller. Add `YourErrorSchema` to a tool's failure union and return that failure in its Effect handler; native MCP error results carry the declared failure.

A handler may fail with anything, as an RPC handler may. A declared failure reaches the caller unchanged. A retryable infrastructure failure, such as a refused database connection, answers as `ServiceUnavailable` and anything else undeclared, defects included, as `InternalServerError`, both from `@shivaedev/errors/taxonomy.ts`. Every tool declares both, as in `failure: Schema.Union([YourErrorSchema, ServiceUnavailable, InternalServerError])`; `toolHandlers` does not compile for a tool that leaves either out, because Effect's `McpServer` would answer it with its own fixed text. Either answer carries the application's `BoundaryWording` instead of the failure's own message. The application words its outages once, through `appModules(modules, { wording })` from `@shivaedev/server/appModules.ts`: the `services` it returns provide that wording to every route of the host, MCP tools included.

Give a tool a `Schema.Struct` success, even for one string. Effect then advertises its `outputSchema` and answers with `structuredContent`, which a client decodes with `callTool({ schema, tool })`. A plain `Schema.String` success answers one text block with no output schema and no `structuredContent`, so the client's schema cannot read it.

### Ask the caller before acting

A tool that needs a confirmation or more input fails with Effect's `McpSchema.InputRequired`, naming its input requests and a `requestState`; declare `McpSchema.InputRequired` in its failure union and `McpSchema.McpRequestContext` among its dependencies. The client answers by calling the tool again with `inputResponses` and that `requestState`, and the handler reads both from `McpRequestContext`. The client must declare the capability it answers with, such as `elicitation: { form: {} }`.

Each answer is a new request that authenticates on its own, so the handler sees the `Identity` of whoever sends it. The `requestState` comes back from the client unsigned: treat it as untrusted input and authorize the action against the current `Identity` when you perform it, never against a caller recorded in the state.

### Run a local stdio server

Use `mcpStdio` from `@shivaedev/mcp/stdio.ts` when an MCP client starts your integration as a child process. Pass the same native toolkit Layer used for HTTP; combine several toolkits with `Layer.mergeAll`. Provide the handlers' application services through Layers.

```ts
import { NodeRuntime, NodeServices } from "@effect/platform-node";
import { Effect, Layer } from "effect";
import { McpServer } from "effect/ai";
import { Identity } from "@shivaedev/identity/identity.ts";
import { mcpStdio } from "@shivaedev/mcp/stdio.ts";

const localUser = McpServer.middleware<{ provides: Identity }>()((effect) => Effect.provideService(effect, Identity, { id: "local-user" }));

mcpStdio({ name: "Local integration", version: "1", tools: userTools.pipe(Layer.provide(localUser.layer)) }).pipe(
	Effect.provide(NodeServices.layer),
	NodeRuntime.runMain,
);
```

`userTools` is the toolkit Layer declared above. `mcpStdio` returns the server as an Effect that runs until the client closes. It requires Effect's `Stdio` service, supplied here by `NodeServices.layer` from `@effect/platform-node`. Stdout carries only MCP messages: logs go to stderr from the start, including while the toolkit Layer is built, and a Layer that fails at startup, such as one missing a setting, logs its failure on stderr, fails with `StdioServerFailed` and leaves stdout empty, so `runMain` exits with code 1 without echoing the failure to stdout. A tool that fails unexpectedly answers `InternalServerError`, as over HTTP, and `mcpStdio` writes the cause to stderr. It writes every cause reported at `Error` severity or worse, including one a tool reports itself with `Effect.withErrorReporting`, masked by `redactingErrorReporter` from `@shivaedev/errors/redactCause.ts`. Effect reports a client's mistake, such as a call to an unknown tool, at `Info`, so it stays off stderr. An `ErrorReporter` the application provides around `mcpStdio`, such as an error tracker, receives the same cause, so the application installs no stderr reporter of its own. The server supports MCP `2026-07-28` and `2025-11-25` over newline-delimited JSON-RPC. Its Layer scope owns the transport and handlers: cancelling a tool call releases its scoped resources, and closing the client interrupts in-flight tools, releases their resources and ends the child process with exit code 0.

Stdio uses the services supplied by the local application. It does not run the HTTP session policy or select permission-based audiences; the application chooses which toolkits to serve and supplies the identity its tools read. Services a tool declares in `dependencies` are request-level in Effect's `McpServer`: supply them through `McpServer.middleware` provided to the toolkit Layer, as `localUser` does here, because `Layer.provide` with the service itself does not satisfy them.

### Connect OAuth to identity and the host

The Better Auth adapter is an optional edge module. Add its provider to the auth instance used by identity, alongside Better Auth's JWT plugin. `mcpProvider` defaults to the `mcp` scope and configures the endpoint's OAuth resource. Pass `scopes: ["mcp", "offline_access"]` to allow refresh tokens; the client must also register the `refresh_token` grant and request `offline_access` during authorization. The application's login and consent pages implement the provider's ordinary UI flow; the provider owns authorization codes, PKCE and tokens.

```ts
import { admin, jwt } from "better-auth/plugins";
import { Effect, Layer } from "effect";
import { HttpRouter } from "effect/http";
import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";
import { betterAuthOauthGrants } from "@shivaedev/identity/server/better-auth/adapters/oauthGrants.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { betterAuthMcp, mcpProvider } from "@shivaedev/mcp/adapters/betterAuth.ts";
import { mcpRoutes } from "@shivaedev/mcp/routes.ts";
import { appHost } from "@shivaedev/server/appDatabase.ts";

const application = Effect.gen(function* () {
	const resource = "https://app.example.com/mcp";
	const mounted = yield* betterAuthMount(
		defineAuth({
			defaultRole: "user",
			options: {
				baseURL: "https://app.example.com",
				plugins: [
					jwt(),
					mcpProvider({
						resource,
						loginPage: "/login",
						consentPage: "/consent",
						allowDynamicClientRegistration: true,
						allowUnauthenticatedClientRegistration: true,
					}),
				],
			},
			roles: Roles,
		}),
		{ origin: { allow: ["https://app.example.com"], missing: "allow" } },
	);
	const grants = betterAuthOauthGrants({ auth: mounted.auth, admitsUser: mounted.admitsUser });
	const oauth = yield* betterAuthMcp({ mounted, resource, roles: Roles }).pipe(Effect.provide(grants));
	return appHost({
		group: Api,
		handlers: Handlers,
		sessions: Layer.succeed(SessionPolicy, mounted.sessions),
		routes: Layer.mergeAll(
			mounted.routes,
			oauth.routes,
			mcpRoutes({
				name: "My app",
				version: "1",
				path: "/mcp",
				resourceMetadataUrl: oauth.resourceMetadataUrl,
				audiences: [{ tools: userTools }, { permission: ManageTools.any, tools: adminTools }],
			}).pipe(HttpRouter.provideRequest(oauth.sessions)),
		),
	});
});
```

`Api` and `Handlers` are the application's existing RPC group and handlers. `betterAuthMcp` takes the whole mount and admits the browser origins of its `sessions.origin`, so the OAuth endpoints and the cookie sessions share the one list the mount's `origin` declares; the mount opens Better Auth on the application's SQL client. Run the Better Auth migrations with the OAuth and JWT plugins included. For existing role management, keep the application's existing role plugin and `RoleSet` in this configuration.

The edge adapter verifies access-token signatures, issuer, endpoint audience, `mcp` scope and the `grant_id` reference, then asks identity’s `OauthGrants` service to resolve that exact grant. The identity Better Auth Layer loads the current user and referenced consent, requires `mcp` in the consent’s current scopes and checks `mounted.admitsUser` afresh on every request. Admission changes apply to the next request with the same token. A failed admission lookup answers a `503` problem without an OAuth challenge. Denied or banned users and clients without the referenced consent receive the same unauthorized response as invalid tokens. Identity resolves the stored role on each request. An invalid token receives a `401` problem with a `WWW-Authenticate` protected-resource metadata pointer. Refusals carry RFC 9457 `application/problem+json` bodies from `@shivaedev/errors`. The metadata names the authorization server and its discovery endpoint, so a client can start OAuth. The protected-resource and authorization-server metadata documents answer with `cache-control: no-store`, as `401` refusals do. MCP bearer credentials are separate from browser session cookies. The OAuth session policy refuses requests carrying a Cookie header, including requests that also carry a valid bearer token. Provide the OAuth policy Layer to the MCP routes before merging them with a cookie-authenticated host.

### Diagnose token refusals

`betterAuthMcp` returns `authenticate(token)` alongside its route and session Layers. It verifies the token and resolves its current OAuth grant. A successful authentication returns `Option.some({ user })`; a refused grant returns `Option.none()`. Missing or malformed `iss`, `aud`, `sub`, `client_id`, `grant_id` or `scope` claims, and any `cnf` claim, fail with `InvalidTokenClaim` from `@shivaedev/mcp/InvalidTokenClaim.ts`. The failure names `claim`, and the adapter logs a warning with that name. Claims and token values stay out of this diagnostic. Blank subjects and client identifiers are invalid too.

Use `authenticate` in application stories to distinguish invalid claims from refused grants. HTTP sessions translate `InvalidTokenClaim` into the ordinary `401` resource challenge. A token with an invalid signature still receives that challenge; verification infrastructure failures remain `AuthUnavailable` and answer `503`.

### Manage client grants

Identity owns grant listing and revocation through its [`OauthGrants` service](https://github.com/ShivaeDev/platform/tree/main/packages/identity#oauth-grants). Provide `betterAuthOauthGrants({ auth: mounted.auth, admitsUser: mounted.admitsUser })` to Effects that use that service. The application authorizes grant management operations.

### Dynamic origins and local keys

When Better Auth uses a dynamic `baseURL`, give it a `fallback`, for example `{ allowedHosts: ["app.example.com"], fallback: "https://app.example.com" }`. The adapter loads OAuth metadata outside a request, so Better Auth needs that origin to determine the issuer.

By default verification fetches the authorization server's JWKS URL. Pass `jwks` to use an in-process public key source instead, including on story hosts whose public origin has no HTTP route:

```ts
// In a module under adapters/, because getJwks returns Better Auth's Promise.
const oauth = yield* betterAuthMcp({
	mounted,
	resource,
	roles: Roles,
	jwks: () => mounted.auth.api.getJwks(),
}).pipe(Effect.provide(grants));
```

The callback returns the public JWK set from the JWT plugin. Signature, issuer, audience and `mcp` scope checks still apply. Signing keys stay with the auth instance.

### Install and limits

```sh
pnpm add @shivaedev/mcp effect
pnpm add better-auth @better-auth/oauth-provider
```

Better Auth is an optional peer of MCP. Identity owns the optional `@better-auth/oauth-provider` peer and its edge exports; MCP's Better Auth adapter uses those exports for provider configuration and discovery. Core `routes.ts` reads identity's `SessionPolicy` from the Effect environment with the same identity and permission semantics; it runs without either OAuth peer installed. Provide the adapter's `sessions` Layer once through the host, or supply another `SessionPolicy` Layer.

The endpoint uses Effect's request-scoped Streamable HTTP transport and MCP `2026-07-28`. Clients must support that protocol; earlier session-based versions and subscription streams are outside this adapter. Each endpoint built by `mcpRoutes` has its own registry, even beside another endpoint on the same host. Requests do not share identities or MCP sessions. For browser clients, both the session policy's `origin` and the route's `allowedOrigins` must accept the Origin; non-browser clients can omit Origin when the session policy allows it. `allowedOrigins` is transport admission, Origin validation against DNS rebinding, not CORS: the host answers CORS for the endpoint from the session policy, so keep the two lists apart.
