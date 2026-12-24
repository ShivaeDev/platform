import { getMigrations } from "better-auth/db/migration";
import { admin, jwt } from "better-auth/plugins";
import { Config, ConfigProvider, DateTime, Effect, Layer, References, ScopedRef } from "effect";
import { HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import { SqlClient } from "effect/sql";
import { ConnectedClients } from "@shivaedev/identity/ConnectedClients.ts";
import { betterAuthDatabase } from "@shivaedev/identity/server/better-auth/adapters/database.ts";
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";
import type { OauthGrants } from "@shivaedev/identity/server/oauthGrants.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { authenticatedUserLayer } from "@shivaedev/identity/server/session.ts";
import { rateLimitWindows } from "@shivaedev/rate-limit/rateLimitWindows.ts";
import { appHost } from "@shivaedev/server/appHost.ts";
import { applicationServices } from "@shivaedev/server/applicationServices.ts";
import { appModules } from "@shivaedev/server/appModules.ts";
import { signInAgain } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { forwardingProxy } from "@shivaedev/test-story/server/forwardingProxy.ts";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { betterAuthMcp, mcpProvider } from "#server/adapters/betterAuth.ts";
import { BrowserApi, browserHandlers } from "#test/browserRpc.ts";
import { openDesk } from "#test/Desk.ts";
import { type Member, TEAM } from "#test/team.ts";
import { audiences, Roles } from "#test/tools.ts";

const UNSERVED_PUBLIC_URL = "https://mcp.story.test";
const DEV_SERVER_URL = "http://127.0.0.1:5173";

export type Outage = "the signing keys cannot be read" | "the list of admitted accounts cannot be read";

export type Address = "behind its dev server" | "public";

export type McpHost = Effect.Success<ReturnType<typeof startHost>>;

// The app has a phone app and its own issuer path, and it admits a list of accounts, because each of these makes signing a client in harder.
export const startHost = Effect.fnUntraced(function* (address: Address) {
	const state: { readonly admitted: Set<string>; outage: Outage | undefined } = { admitted: new Set(Object.keys(TEAM)), outage: undefined };
	const { publicUrl, settings, tokens } = address === "public" ? publicAddress() : devServer();
	const resource = `${publicUrl}/mcp`;
	const resetTokens = new Map<string, string>();
	const options = {
		advanced: { disableOriginCheck: false },
		...settings,
		emailAndPassword: {
			enabled: true,
			sendResetPassword: ({ token, user }: { readonly token: string; readonly user: { readonly id: string } }) => {
				resetTokens.set(user.id, token);
				return Promise.resolve();
			},
		},
		logger: { disabled: true },
		plugins: [admin(), tokens, mcpProvider({ resource })],
	};
	const database = yield* betterAuthDatabase();
	yield* Effect.promise(async () => (await getMigrations({ ...options, database })).runMigrations());
	yield* rateLimitWindows.apply;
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
		{ origin: { allow: [], missing: "allow", sameOrigin: true }, signIn: { accounts } },
	).pipe(
		Effect.provide(
			ConfigProvider.layer(
				ConfigProvider.fromEnv({ env: { "BETTER_AUTH_SECRET": "mcp-story-secret-with-at-least-thirty-two-characters", "NODE_ENV": "development" } }),
			),
		),
	);
	const desk = yield* openDesk;
	const mcp = yield* betterAuthMcp({ audiences: audiences(desk), mounted, name: "Story app", resource, version: "1" });
	const recorder = yield* logRecorder;
	const modules = yield* appModules([{ applicationServices: applicationServices<OauthGrants>(), module: ConnectedClients }], {
		wording: { message: "Story app hit a snag.", unavailable: "Story app is busy. Try again soon." },
	});
	const serve = Effect.fnUntraced(function* (onPort: number) {
		const host = appHost({
			config: { port: onPort },
			group: BrowserApi.merge(modules.group),
			handlers: Layer.mergeAll(browserHandlers, modules.handlers, authenticatedUserLayer()),
			routes: Layer.mergeAll(mounted.routes, mcp.routes),
			services: Layer.merge(modules.services, mcp.grants),
			sessions: Layer.succeed(SessionPolicy, mounted.sessions),
		}).pipe(Layer.provide(recorder.layer), Layer.provide(Layer.succeed(References.MinimumLogLevel, "All")));
		const { address: listening } = yield* HttpServer.HttpServer.pipe(Effect.provideContext(yield* Layer.build(host)));
		if (!NetAddress.isInetAddress(listening)) {
			return yield* Effect.die("The app listens on a TCP port");
		}
		return listening.port;
	});
	const running = yield* ScopedRef.fromAcquire(serve(0));
	const port = yield* ScopedRef.get(running);
	const hostUrl = `http://127.0.0.1:${port}`;
	const baseUrl = address === "public" ? hostUrl : (yield* forwardingProxy(hostUrl, { headers: { host: new URL(DEV_SERVER_URL).host } })).url;
	// The old process gives its port back before the new one listens on it, and the deploy is over once the app answers again.
	const deploys = Effect.gen(function* () {
		yield* ScopedRef.set(running, Effect.succeed(port));
		yield* ScopedRef.set(running, serve(port));
		yield* Effect.tryPromise(() => fetch(`${baseUrl}/.well-known/oauth-protected-resource/mcp`)).pipe(Effect.retry({ times: 5 }));
	});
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
		deploys,
		desk,
		logs: recorder.logs,
		pageOrigin: address === "public" ? baseUrl : DEV_SERVER_URL,
		publicUrl,
		resetTokens,
		resource,
		state,
		team: yield* Effect.all({ Ada: join("Ada"), Alice: join("Alice"), Bob: join("Bob") }),
	};
});

function publicAddress() {
	return {
		publicUrl: UNSERVED_PUBLIC_URL,
		settings: { "baseURL": { allowedHosts: ["127.0.0.1:*", new URL(UNSERVED_PUBLIC_URL).host], fallback: UNSERVED_PUBLIC_URL } },
		tokens: jwt({ jwt: { issuer: `${UNSERVED_PUBLIC_URL}/identity/tenant` } }),
	};
}

function devServer() {
	return { publicUrl: DEV_SERVER_URL, settings: {}, tokens: jwt() };
}
