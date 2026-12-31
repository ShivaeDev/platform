import { type Cause, Clock, ConfigProvider, Context, Effect, Exit, Layer, Option, Predicate, References, Scope } from "effect";
import { HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import { errorWords } from "@shivaedev/test-story/server/answers.ts";
import { type LogRecorder, logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import type { otlpReceiver } from "@shivaedev/test-story/server/otlpReceiver.ts";
import { finishExports } from "#test/app-host/finishExports.ts";

type Served = Layer.Layer<never, unknown>;

export interface HostState {
	readonly answers: string[];
	build: () => Served;
	collector?: Effect.Success<ReturnType<typeof otlpReceiver>>;
	env: Record<string, string>;
	readonly logs: LogRecorder;
	process: Layer.Layer<never>;
	readonly reported: Cause.Cause<unknown>[];
	running?: { readonly address: string; readonly context: Context.Context<never>; readonly scope: Scope.Closeable } | undefined;
	url: string;
}

export const newHost = Effect.fnUntraced(function* (build: () => Served, env: Record<string, string> = {}) {
	const host: HostState = { answers: [], build, env, logs: yield* logRecorder, process: Layer.empty, reported: [], url: "" };
	yield* Effect.addFinalizer(() => stop(host));
	return host;
});

// Like a process of its own, a host sees nothing of its story but the clock, and shares no Layer with another host.
export const start = Effect.fnUntraced(function* (host: HostState) {
	const clock = yield* Clock.Clock;
	const scope = yield* Scope.make();
	const layer = host
		.build()
		.pipe(
			Layer.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env: host.env, preserveEmptyStrings: true }))),
			Layer.provide(host.process),
			Layer.provideMerge(Layer.merge(host.logs.layer, Layer.succeed(References.MinimumLogLevel, "Debug"))),
		);
	const context = yield* Layer.buildWithMemoMap(layer, Layer.makeMemoMapUnsafe(), scope).pipe(
		Effect.updateContext((_story: Context.Context<never>) => Context.make(Clock.Clock, clock)),
		Effect.onError(() => Scope.close(scope, Exit.void)),
	);
	host.running = { address: "nowhere", context, scope };
	const listening = Option.map(Context.getOption(context, HttpServer.HttpServer), ({ address }) => address);
	if (Option.isSome(listening) && NetAddress.isInetAddress(listening.value)) {
		host.running = { ...host.running, address: NetAddress.formatIp(listening.value.address) };
		host.url = `http://127.0.0.1:${listening.value.port}`;
	}
});

// What the person who starts a host with wrong settings reads.
export function attempt(host: HostState) {
	return Effect.match(start(host), {
		onFailure: (error) => (Predicate.hasProperty(error, "message") && error.message !== "" ? String(error.message) : errorWords(error)),
		onSuccess: () => "started",
	});
}

export function runningOf(host: HostState) {
	return Option.getOrThrowWith(Option.fromUndefinedOr(host.running), () => new Error("The host is not running"));
}

export function stop(host: HostState) {
	return Effect.suspend(() => {
		const running = host.running;
		host.running = undefined;
		return running === undefined ? Effect.void : finishExports(Scope.close(running.scope, Exit.void)).pipe(Effect.orDie);
	});
}
