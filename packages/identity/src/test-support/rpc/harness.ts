import { ConfigProvider, Effect, Exit, Layer, References, Scope } from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest, HttpRouter } from "effect/http";
import { type Rpc, RpcClient, type RpcGroup, RpcSerialization, RpcServer } from "effect/rpc";
import { memoryStore } from "@shivaedev/rate-limit/memoryStore.ts";
import { AUTH_TEST_SECRET, signedInUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { logRecorder, type RecordedLog } from "@shivaedev/test-story/server/logRecorder.ts";
import { spanRecorder } from "@shivaedev/test-story/server/spanRecorder.ts";
import { betterAuthDatabase } from "#server/better-auth/adapters/database.ts";
import { betterAuthMount } from "#server/better-auth/mount.ts";
import { aroundApi } from "#test/better-auth/aroundApi.ts";

export const ORIGIN = "http://localhost:3000";

export const recorder = Effect.gen(function* () {
	const logging = yield* logRecorder;
	const tracing = yield* spanRecorder;
	const layer = Layer.mergeAll(logging.layer, tracing.layer, Layer.succeed(References.MinimumLogLevel, "All"));
	return { layer, logs: logging.logs, spans: tracing.spans };
});

export type Recorder = Effect.Success<typeof recorder>;

export const providerOptions = {
	"baseURL": ORIGIN,
	emailAndPassword: { enabled: true },
	session: { cookieCache: { enabled: false } },
};

export const createProvider = Effect.fnUntraced(function* () {
	const scope = yield* Scope.fork(yield* Scope.Scope);
	const database = yield* betterAuthDatabase().pipe(Scope.provide(scope));
	const run = Effect.runPromiseWith(yield* Effect.context<never>());
	function close() {
		return run(Scope.close(scope, Exit.void));
	}
	const { auth, sessions } = yield* betterAuthMount({ options: { ...providerOptions, database } }).pipe(
		Effect.provide(memoryStore),
		Effect.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env: { "BETTER_AUTH_SECRET": AUTH_TEST_SECRET } }))),
		Scope.provide(scope),
	);
	let lookups = 0;
	aroundApi(auth, "getSession", (_headers, lookup) => {
		lookups += 1;
		return lookup();
	});
	return { auth, close, lookups: () => lookups, sessions };
});

export type Provider = Effect.Success<ReturnType<typeof createProvider>>;

export const mintSession = Effect.fnUntraced(function* (provider: Provider, name: string) {
	const login = yield* signedInUser(provider.auth, { email: `${name}@example.test`, name });
	return { cookie: login.headers.get("cookie") ?? "", token: login.session.token, userId: login.user.id };
});

export function rpcHttp<TRpcs extends Rpc.Any>(group: RpcGroup.RpcGroup<TRpcs>) {
	return RpcServer.layerHttp({ group, path: "/rpc", protocol: "http" });
}

export function serve(layer: Layer.Layer<never, never, HttpRouter.HttpRouter | RpcSerialization.RpcSerialization>) {
	return HttpRouter.toWebHandler(layer.pipe(Layer.provide(RpcSerialization.layerJson)), { disableLogger: true });
}

export function httpClient(app: { readonly handler: (request: Request) => Promise<Response> }, headers: Readonly<Record<string, string>>) {
	return RpcClient.layerProtocolHttp({
		transformClient: (client) => HttpClient.mapRequest(client, HttpClientRequest.setHeaders(headers)),
		url: `${ORIGIN}/rpc`,
	}).pipe(
		Layer.provide([FetchHttpClient.layer, RpcSerialization.layerJson]),
		Layer.provide(Layer.succeed(FetchHttpClient.Fetch, (input, init) => app.handler(new Request(input, init)))),
	);
}

export function mentions(log: RecordedLog, message: string) {
	return Array.isArray(log.message) ? log.message.includes(message) : log.message === message;
}

export function annotationsOf(logs: readonly RecordedLog[], message: string) {
	return logs.filter((log) => mentions(log, message)).map((log) => log.annotations);
}
