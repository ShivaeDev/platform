import { createServer } from "node:http";
import { NodeHttpServer } from "@effect/platform-node";
import type { BetterAuthOptions } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import { testUtils } from "better-auth/plugins";
import { type Cause, ConfigProvider, Effect, Layer, Schema } from "effect";
import { FetchHttpClient, Headers, HttpClient, HttpClientRequest, HttpRouter, HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import { Rpc, RpcClient, RpcGroup, RpcSerialization, RpcServer } from "effect/rpc";
import { memoryStore } from "@shivaedev/rate-limit/memoryStore.ts";
import { Identity } from "#identity.ts";
import { Authenticated, RequestTracing } from "#middleware.ts";
import { betterAuthDatabase } from "#server/better-auth/adapters/database.ts";
import type { SignInPolicy } from "#server/better-auth/adapters/signInGate.ts";
import { betterAuthMount } from "#server/better-auth/mount.ts";
import { SessionPolicy } from "#server/SessionPolicy.ts";
import { authenticatedLayer, authenticatedUserWithProviderAccountsLayer } from "#server/session.ts";
import { requestTracingLayer } from "#server/tracing.ts";
import { ProviderAccounts, providerAccountHandlers, readProviderAccounts } from "#test/better-auth/providerAccounts.ts";
import { hostRequestLimit } from "#test/hostRequestLimit.ts";
import { recorder } from "#test/rpc/harness.ts";
import { mintSessions } from "#test/sign-in-policy/mintSessions.ts";
import { storedPolicy } from "#test/sign-in-policy/stored.ts";

const Api = RpcGroup.make(Rpc.make("Whoami", { success: Schema.String }))
	.middleware(Authenticated)
	.middleware(RequestTracing);
const handlers = Api.toLayer({ Whoami: () => Effect.map(Identity, ({ id }) => id) });

export const policyHost = Effect.fnUntraced(function* (
	env: Record<string, string>,
	signIn: SignInPolicy<Cause.UnknownError> | undefined,
	app: { readonly sessionsOpen: boolean; readonly providerAccounts?: boolean },
) {
	const pool = yield* betterAuthDatabase();
	const options = {
		database: pool,
		databaseHooks: { session: { create: { before: async (session) => (app.sessionsOpen ? { data: session } : false) } } },
		emailAndPassword: { enabled: true },
		logger: { disabled: true },
		plugins: [testUtils()],
		secret: "sign-in-policy-story-secret-with-32-characters",
		session: { cookieCache: { enabled: false } },
		socialProviders: { github: { clientId: "story-client", clientSecret: "story-secret" } },
	} satisfies BetterAuthOptions;
	yield* Effect.promise(async () => {
		await (await getMigrations(options)).runMigrations();
	});
	const { secret, ...hosted } = options;
	const mounted = yield* betterAuthMount({ options: hosted }, { signIn })
		.pipe(Effect.provide(memoryStore))
		// The story changes env while the host runs, so the secret joins the live provider instead of a copy of env.
		.pipe(Effect.provide(ConfigProvider.layerAdd(ConfigProvider.fromEnv({ env: { "BETTER_AUTH_SECRET": secret } }), { asPrimary: true })))
		.pipe(Effect.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env }))));
	let accountLookups = 0;
	const accounts = app.providerAccounts
		? mounted.admittedSessions(
				(headers) => mounted.auth.api.getSession({ headers }),
				(headers) => {
					accountLookups += 1;
					return mounted.auth.api.listUserAccounts({ headers });
				},
			)
		: undefined;
	const sessions = {
		origin: () => true,
		provider: accounts ?? mounted.sessions.provider,
	};
	const accountRpc =
		accounts === undefined
			? Layer.empty
			: RpcServer.layerHttp({ group: ProviderAccounts, path: "/accounts", protocol: "http" }).pipe(
					Layer.provide([providerAccountHandlers, authenticatedUserWithProviderAccountsLayer(), RpcSerialization.layerNdjson]),
				);
	const rpc = RpcServer.layerHttp({ group: Api, path: "/rpc", protocol: "http" }).pipe(
		Layer.provide([handlers, authenticatedLayer(), requestTracingLayer(), RpcSerialization.layerJson]),
	);
	const recorded = yield* recorder;
	const context = yield* Layer.build(
		HttpRouter.serve(Layer.mergeAll(mounted.routes, rpc, accountRpc, hostRequestLimit), { disableLogger: true }).pipe(
			Layer.provideMerge(NodeHttpServer.layer(createServer, { host: "127.0.0.1", port: 0 })),
			Layer.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env }))),
			Layer.provide(recorded.layer),
			Layer.provide(Layer.succeed(SessionPolicy, sessions)),
		),
	);
	const server = yield* HttpServer.HttpServer.pipe(Effect.provideContext(context));
	if (!NetAddress.isInetAddress(server.address)) {
		return yield* Effect.die("The sign-in policy host needs a TCP listener");
	}
	const baseUrl = `http://127.0.0.1:${server.address.port}`;
	function whoami(cookie: string) {
		return Effect.gen(function* () {
			const client = yield* RpcClient.make(Api);
			return yield* Effect.result(client.Whoami());
		}).pipe(
			Effect.provide(
				RpcClient.layerProtocolHttp({
					transformClient: (client) =>
						HttpClient.mapRequest(client, HttpClientRequest.setHeaders({ cookie, origin: baseUrl, "x-request-id": "policy-request" })),
					url: `${baseUrl}/rpc`,
				}).pipe(Layer.provide([FetchHttpClient.layer, RpcSerialization.layerJson])),
			),
			Effect.scoped,
		);
	}
	function resolveSession(cookie: string) {
		return sessions.provider
			.get(Headers.fromInput({ cookie, host: new URL(baseUrl).host }))
			.pipe(Effect.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env }))));
	}
	return {
		...storedPolicy(mounted.auth),
		accountLookups: () => accountLookups,
		baseUrl,
		logs: recorded.logs,
		mintSession: (person: string, accountId: string, devices: readonly string[] = ["browser"]) => mintSessions(options, person, accountId, devices),
		providerAccounts: (cookie: string) =>
			readProviderAccounts(
				baseUrl,
				(input, init) => {
					const request = new Request(input, init);
					request.headers.set("cookie", cookie);
					return fetch(request);
				},
				"providerAccounts",
				"/accounts",
			),
		resolveSession,
		revokeUnadmitted: mounted.revokeUnadmitted.pipe(Effect.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env })))),
		spans: recorded.spans,
		whoami,
	};
});

export type PolicyHost = Effect.Success<ReturnType<typeof policyHost>>;
