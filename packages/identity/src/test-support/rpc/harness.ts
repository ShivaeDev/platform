import { type Cause, ConfigProvider, Context, Effect, Exit, Layer, Logger, References, Scope, Tracer } from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest, HttpRouter } from "effect/http";
import { type Rpc, RpcClient, type RpcGroup, RpcSerialization, RpcServer } from "effect/rpc";
import { memoryStore } from "@shivaedev/rate-limit/memoryStore.ts";
import { AUTH_TEST_SECRET, signedInUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { betterAuthDatabase } from "#server/better-auth/adapters/database.ts";
import { betterAuthMount } from "#server/better-auth/mount.ts";
import { aroundApi } from "#test/better-auth/aroundApi.ts";

export const ORIGIN = "http://localhost:3000";

export interface LogRecord {
	readonly annotations: Readonly<Record<string, unknown>>;
	readonly cause: Cause.Cause<unknown>;
	readonly level: string;
	readonly message: unknown;
	readonly traceId: string | undefined;
}

export function recorder() {
	const logs: LogRecord[] = [];
	const spans: Tracer.NativeSpan[] = [];
	const logger = Logger.make((options) => {
		logs.push({
			annotations: options.fiber.getRef(References.CurrentLogAnnotations),
			cause: options.cause,
			level: options.logLevel,
			message: options.message,
			traceId: Context.getOrUndefined(options.fiber.context, Tracer.ParentSpan)?.traceId,
		});
	});
	const tracer = Tracer.make({
		span: (options) => {
			const span = new Tracer.NativeSpan(options);
			spans.push(span);
			return span;
		},
	});
	const layer = Layer.mergeAll(Logger.layer([logger]), Layer.succeed(Tracer.Tracer, tracer), Layer.succeed(References.MinimumLogLevel, "All"));
	return { layer, logs, spans };
}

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

export function annotationsOf(logs: readonly LogRecord[], message: string) {
	return logs.filter((log) => (Array.isArray(log.message) ? log.message.includes(message) : log.message === message)).map((log) => log.annotations);
}
