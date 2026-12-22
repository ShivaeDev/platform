import { createServer } from "node:http";
import { getMigrations } from "better-auth/db/migration";
import { admin, jwt } from "better-auth/plugins";
import { Config, ConfigProvider, DateTime, Effect, Layer, References } from "effect";
import { HttpRouter } from "effect/http";
import { SqlClient } from "effect/sql";
import { betterAuthDatabase } from "@shivaedev/identity/server/better-auth/adapters/database.ts";
import { betterAuthOauthGrants } from "@shivaedev/identity/server/better-auth/adapters/oauthGrants.ts";
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { memoryStore } from "@shivaedev/rate-limit/memoryStore.ts";
import { appHost } from "@shivaedev/server/appHost.ts";
import { appModules } from "@shivaedev/server/appModules.ts";
import { signInAgain } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { loopbackServer } from "@shivaedev/test-story/server/adapters/loopback.ts";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { betterAuthMcp, mcpProvider } from "#adapters/betterAuth.ts";
import { mcpRoutes } from "#routes.ts";
import { BrowserApi, browserHandlers } from "#test/browserRpc.ts";
import { openDesk } from "#test/Desk.ts";
import { type Member, TEAM } from "#test/team.ts";
import { archiveTools, audiences, Roles } from "#test/tools.ts";

// Nothing serves the public address, so the app would shut everybody out if it fetched anything of its own from there.
const PUBLIC_URL = "https://mcp.story.test";

export type Outage = "the signing keys cannot be read" | "the list of admitted accounts cannot be read";

export type McpHost = Effect.Success<ReturnType<typeof startHost>>;

// The app has a phone app and its own issuer path, and it admits a list of accounts, because each of these makes signing a client in harder.
export const startHost = Effect.fnUntraced(function* () {
	const state: { readonly admitted: Set<string>; outage: Outage | undefined } = { admitted: new Set(Object.keys(TEAM)), outage: undefined };
	const port = Number(new URL(yield* Effect.scoped(loopbackServer(createServer()))).port);
	const baseUrl = `http://127.0.0.1:${port}`;
	const resource = `${PUBLIC_URL}/mcp`;
	const options = {
		advanced: { disableOriginCheck: false },
		"baseURL": { allowedHosts: ["127.0.0.1:*", new URL(PUBLIC_URL).host], fallback: PUBLIC_URL },
		database: yield* betterAuthDatabase(),
		logger: { disabled: true },
		plugins: [
			admin(),
			jwt({ jwt: { issuer: `${PUBLIC_URL}/identity/tenant` } }),
			mcpProvider({
				allowDynamicClientRegistration: true,
				allowUnauthenticatedClientRegistration: true,
				consentPage: "/consent",
				loginPage: "/login",
				resource,
				scopes: ["mcp", "offline_access"],
			}),
		],
	};
	yield* Effect.promise(async () => (await getMigrations(options)).runMigrations());
	const accounts = Config.flatMap(Config.succeed(undefined), () =>
		state.outage === "the list of admitted accounts cannot be read"
			? Config.fail(new ConfigProvider.SourceError({ message: "cannot read the accounts, token=accounts-story-secret" }))
			: Config.succeed([...state.admitted].map((accountId) => ({ accountId, providerId: "story" }))),
	);
	const sql = yield* SqlClient.SqlClient;
	const breaks = Effect.fnUntraced(function* (outage: Outage) {
		state.outage = outage;
		yield* outage === "the signing keys cannot be read"
			? sql`alter table jwks rename to jwks_away`
			: sql`alter table if exists jwks_away rename to jwks`;
	});
	const mounted = yield* betterAuthMount(
		{ defaultRole: "user", nativeOrigins: ["https://app.phone.test"], options, roles: Roles },
		{ origin: { allow: [baseUrl], missing: "allow" }, signIn: { accounts } },
	).pipe(
		Effect.provide(memoryStore),
		Effect.provide(
			ConfigProvider.layer(ConfigProvider.fromEnv({ env: { "BETTER_AUTH_SECRET": "mcp-story-secret-with-at-least-thirty-two-characters" } })),
		),
	);
	const grants = betterAuthOauthGrants({ admitsUser: mounted.admitsUser, auth: mounted.auth });
	const oauth = yield* betterAuthMcp({
		mounted,
		resource,
	}).pipe(Effect.provide(grants));
	const desk = yield* openDesk;
	const recorder = yield* logRecorder;
	const modules = yield* appModules([], { wording: { message: "Story app hit a snag.", unavailable: "Story app is busy. Try again soon." } });
	const endpoint = { name: "Story app", resourceMetadataUrl: oauth.resourceMetadataUrl, version: "1" };
	yield* Layer.build(
		appHost({
			config: { port },
			group: BrowserApi,
			handlers: browserHandlers,
			routes: Layer.mergeAll(
				mounted.routes,
				oauth.routes,
				Layer.mergeAll(
					mcpRoutes({ ...endpoint, audiences: audiences(desk), path: "/mcp" }),
					mcpRoutes({ ...endpoint, audiences: [{ tools: archiveTools }], path: "/archive/mcp" }),
				).pipe(HttpRouter.provideRequest(oauth.sessions)),
			),
			services: modules.services,
			sessions: Layer.succeed(SessionPolicy, mounted.sessions),
		}).pipe(Layer.provide(recorder.layer), Layer.provide(Layer.succeed(References.MinimumLogLevel, "All"))),
	);
	const { adapter, internalAdapter } = yield* Effect.promise(() => mounted.auth.$context);
	// The team signed up long ago, so its members are stored without going through the sign-up that the list of accounts guards.
	const join = Effect.fnUntraced(function* (name: Member) {
		const now = DateTime.toDateUtc(yield* DateTime.now);
		const profile = {
			createdAt: now,
			email: `${name.toLowerCase()}@app.test`,
			emailVerified: true,
			id: name,
			name,
			role: TEAM[name],
			updatedAt: now,
		};
		yield* Effect.promise(() => adapter.create({ data: profile, forceAllowId: true, model: "user" }));
		yield* Effect.promise(() => internalAdapter.createAccount({ accountId: name, providerId: "story", userId: name }));
		const { headers } = yield* signInAgain(mounted.auth, name);
		return { cookie: headers.get("cookie") ?? "", id: name };
	});
	return {
		auth: mounted.auth,
		baseUrl,
		breaks,
		desk,
		grants,
		logs: recorder.logs,
		publicUrl: PUBLIC_URL,
		resource,
		state,
		team: yield* Effect.all({ Ada: join("Ada"), Alice: join("Alice"), Bob: join("Bob") }),
	};
});
