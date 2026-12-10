import { Config, ConfigProvider, Effect, Layer, Schema } from "effect";
import { HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import { RpcSerialization, RpcServer } from "effect/rpc";
import { memoryStore } from "@shivaedev/rate-limit/memoryStore.ts";
import { appHost } from "@shivaedev/server/appHost.ts";
import { AUTH_TEST_SECRET, mintUser, signedInUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { accountRoleSeed } from "#server/better-auth/adapters/accountRoleSeed.ts";
import { betterAuthDatabase } from "#server/better-auth/adapters/database.ts";
import { defineAuth } from "#server/better-auth/define.ts";
import { migrateBetterAuth } from "#server/better-auth/migrate.ts";
import { betterAuthMount } from "#server/better-auth/mount.ts";
import { permissionLayer } from "#server/permissionLayer.ts";
import { SessionPolicy } from "#server/SessionPolicy.ts";
import { authenticatedUserLayer, authenticatedUserWithProviderAccountsLayer } from "#server/session.ts";
import { AdminApi, adminHandlers, adminRoutes } from "#test/auth/adminApi.ts";
import { ManagementPermission, TestRoles, ToolsPermission } from "#test/auth/permissions.ts";
import { ProviderAccounts, providerAccountHandlers, readProviderAccounts } from "#test/better-auth/providerAccounts.ts";
import { storyClock, withIdentityDatabase } from "#test/clock.ts";
import { postgres, testDatabase } from "#test/postgres.ts";

const SessionUser = Schema.Struct({ user: Schema.Struct({ email: Schema.String }) });

export const mintedSessions = storyKit({
	around: withIdentityDatabase,
	clock: storyClock,
	*create() {
		const options = {
			account: { "encryptOAuthTokens": true },
			database: yield* betterAuthDatabase(),
			emailAndPassword: {
				enabled: true,
				password: { hash: () => Promise.reject(new Error("A session precondition must not hash passwords")) },
			},
			logger: { disabled: true },
			session: { cookieCache: { enabled: false } },
			socialProviders: { github: { clientId: "minted-client", clientSecret: "minted-secret" } },
		};
		const auth = defineAuth({ defaultRole: "user", options, roles: TestRoles });
		yield* migrateBetterAuth(auth);
		const mounted = yield* betterAuthMount(auth, {
			origin: { allow: [], missing: "allow" },
			roleSeed: accountRoleSeed(auth, "operator", Config.succeed([{ accountId: "alice-github", providerId: "github" }])),
		}).pipe(
			Effect.provide(memoryStore),
			Effect.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env: { "BETTER_AUTH_SECRET": AUTH_TEST_SECRET } }))),
		);
		const activity: { handlerRequests: string[] } = { handlerRequests: [] };
		const accountRpc = RpcServer.layerHttp({ group: ProviderAccounts, path: "/accounts", protocol: "http" }).pipe(
			Layer.provide([providerAccountHandlers, authenticatedUserWithProviderAccountsLayer(), RpcSerialization.layerNdjson]),
		);
		const context = yield* Layer.build(
			appHost({
				config: { host: "127.0.0.1", port: 0 },
				group: AdminApi,
				handlers: adminHandlers(activity).pipe(
					Layer.provideMerge(Layer.mergeAll(permissionLayer(ToolsPermission), permissionLayer(ManagementPermission), authenticatedUserLayer())),
				),
				routes: Layer.mergeAll(mounted.routes, adminRoutes(activity), accountRpc),
				sessions: Layer.succeed(SessionPolicy, mounted.sessions),
			}),
		);
		const server = yield* HttpServer.HttpServer.pipe(Effect.provideContext(context));
		if (!NetAddress.isInetAddress(server.address)) {
			return yield* Effect.die("Minted session stories require a TCP listener");
		}
		return {
			auth: mounted.auth,
			baseUrl: `http://127.0.0.1:${server.address.port}`,
			declaration: auth,
			httpVisitors: new Map<string, Effect.Success<ReturnType<typeof httpVisitor>>>(),
			visitors: new Map<string, { id: string; headers: Headers }>(),
		};
	},
	layer: postgres,
	name: "sessions minted through the mounted host",
	runIf: testDatabase,
	stages: ["signed in"],
	verbs: (engine, story) => ({
		accessToken: (name: string, providerId: string) =>
			Effect.promise(async () => {
				story.tell(`the host asks Better Auth for ${name}'s ${providerId} access token`);
				const headers = new Headers(visitor(engine, name).headers);
				headers.set("host", new URL(engine.baseUrl).host);
				const accounts = await engine.auth.api.listUserAccounts({ headers });
				const account = accounts.find((linked) => linked.providerId === providerId);
				if (account === undefined) {
					return `no ${providerId} account`;
				}
				const { accessToken, scopes } = await engine.auth.api.getAccessToken({ body: { accountId: account.id }, headers });
				return { accessToken, scopes };
			}),
		linkedAccounts: (name: string) => {
			story.tell(`${name} reads her linked accounts through an RPC that requires provider accounts`);
			const { headers } = visitor(engine, name);
			return readProviderAccounts(
				engine.baseUrl,
				(input, init) => {
					const request = new Request(input, init);
					// This host trusts no browser origin, so the call comes from a client without one, as requestTools does.
					request.headers.delete("origin");
					request.headers.set("cookie", headers.get("cookie") ?? "");
					return fetch(request);
				},
				"providerAccounts",
				"/accounts",
			);
		},
		requestTools: (name: string) =>
			Effect.promise(async () => {
				story.tell(`${name} requests the protected tools over HTTP`);
				const response = await fetch(`${engine.baseUrl}/admin-tools`, { headers: visitor(engine, name).headers });
				return { body: await response.text(), status: response.status };
			}),
		sessionSeenBy: Effect.fnUntraced(function* (name: string) {
			story.tell(`${name}'s HTTP visitor asks Better Auth whose session it carries`);
			const client = engine.httpVisitors.get(name);
			if (client === undefined) {
				return yield* Effect.die(`No HTTP visitor named ${name}.\nhelp: Start the story with mintedIntoVisitor("${name}").`);
			}
			const response = yield* client.request("/api/auth/get-session");
			const body = yield* Effect.promise(() => response.text());
			const session = yield* Schema.decodeUnknownEffect(Schema.fromJsonString(Schema.NullOr(SessionUser)))(body).pipe(Effect.orDie);
			return session === null ? "no session" : `signed in as ${session.user.email}`;
		}),
	}),
});

function visitor(engine: { readonly visitors: ReadonlyMap<string, { readonly headers: Headers }> }, name: string) {
	const found = engine.visitors.get(name);
	if (found === undefined) {
		throw new Error(`No visitor named ${name}.\nhelp: Start the story with a trait that signs ${name} in.`);
	}
	return found;
}

export function mintedWithGitHub(name: string) {
	return mintedSessions.trait(
		"signed in",
		`${name} is minted from the host's auth declaration with a linked GitHub account, its access token and scopes`,
		function* (engine) {
			const { user, headers } = yield* mintUser(engine.declaration, { origin: engine.baseUrl }, name, {
				providerAccounts: [{ accessToken: `${name}-github-token`, accountId: `${name}-github`, providerId: "github", scopes: ["repo", "read:org"] }],
			});
			engine.visitors.set(name, { headers, id: user.id });
		},
	);
}

export function mintedIntoVisitor(name: string) {
	return mintedSessions.trait(
		"signed in",
		`${name} is minted from the host's auth declaration and her HTTP visitor holds the session cookie`,
		function* (engine) {
			const { cookies, user } = yield* mintUser(engine.declaration, { origin: engine.baseUrl }, name);
			const client = yield* httpVisitor(engine.baseUrl);
			yield* client.seedCookies(cookies);
			engine.httpVisitors.set(name, client);
			engine.visitors.set(name, { headers: new Headers(), id: user.id });
		},
	);
}

export function signedIn(name: string) {
	return mintedSessions.trait("signed in", `${name} starts with a session minted through the mounted auth`, function* (engine) {
		const { user, headers } = yield* signedInUser(engine.auth, {
			email: `${name}@minted.test`,
			name,
			providerAccounts: [{ accountId: `${name}-github`, providerId: "github" }],
		});
		engine.visitors.set(name, { headers, id: user.id });
	});
}
