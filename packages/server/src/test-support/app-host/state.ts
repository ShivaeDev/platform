import type { Agent } from "node:http";
import { type Cause, type Deferred, Effect, Layer, type LogLevel, type Tracer } from "effect";
import type { HttpRouter, HttpServer } from "effect/http";
import type { NativeOrigins } from "@shivaedev/identity/server/NativeOrigins.ts";
import type { PostgresTestDatabaseService } from "@shivaedev/test-sql/server/database.ts";
import type { disconnectProxy } from "@shivaedev/test-sql/server/disconnectProxy.ts";
import { type LogRecorder, logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import type { AssetOptions } from "#AssetOptions.ts";
import type { PlatformRuntime } from "#adapters/makePlatformRuntime.ts";
import type { BrowserErrorOptions } from "#browserErrorRoute.ts";
import type { ClientAbortState } from "#test/app-host/clientAbortFixture.ts";
import type { Upstream } from "#test/app-host/fetchRouteVerbs.ts";
import type { SubscriptionState } from "#test/app-host/subscription.ts";
import { otlpHost } from "#test/otlpHost.ts";
import type { otlpReceiver } from "#test/otlpReceiver.ts";

export interface HostState {
	address: unknown;
	adminSession: { role: string; unavailable: boolean };
	agent?: Agent;
	aliasHosts?: readonly string[];
	applicationClockWakeups: number;
	applicationName?: string;
	assets?: string | AssetOptions;
	bindAddress: string;
	blobStorageUrl?: string;
	bootFailure?: import("effect").Cause.Cause<unknown>;
	browserErrors?: BrowserErrorOptions;
	browserTraces?: boolean;
	build: (state: HostState) => Layer.Layer<HttpServer.HttpServer, unknown>;
	calls: (string | Buffer)[];
	cleanup: (() => void | Promise<void>)[];
	clientAbort?: ClientAbortState;
	config: { port?: number; host?: string; maxBodySize?: number; sensitiveKeys?: readonly string[] };
	database?: PostgresTestDatabaseService;
	env: Record<string, string>;
	expectBootFailure: boolean;
	lifecycle: string[];
	readonly logs: LogRecorder;
	lookups: string[];
	loopback: boolean;
	minimumLogLevel: LogLevel.LogLevel;
	nativeOrigins?: NativeOrigins;
	nativeSpans: Tracer.NativeSpan[];
	process: Layer.Layer<never>;
	proxy?: Effect.Success<ReturnType<typeof disconnectProxy>>;
	receiver?: Awaited<ReturnType<typeof otlpReceiver>>;
	reported: Cause.Cause<unknown>[];
	requestLogging?: { readonly started: Deferred.Deferred<void>; readonly release: Deferred.Deferred<void> };
	response?: {
		readonly answers?: Readonly<Record<string, string>>;
		readonly body?: string;
		readonly cacheControl: string | null;
		readonly status: number;
	};
	routes: Layer.Layer<never, never, HttpRouter.HttpRouter | HttpRouter.Request<"Error", unknown>>;
	rpcPath: HttpRouter.PathInput;
	runtime?: PlatformRuntime<HttpServer.HttpServer, unknown>;
	runtimeLifecycle: string[];
	subscription?: SubscriptionState;
	upstream?: Upstream;
	url: string;
}

export const emptyHost = Effect.gen(function* () {
	const host: HostState = {
		address: undefined,
		adminSession: { role: "user", unavailable: false },
		applicationClockWakeups: 0,
		bindAddress: "",
		build: (state) => otlpHost(state),
		calls: [],
		cleanup: [],
		config: { port: 0 },
		env: {},
		expectBootFailure: false,
		lifecycle: [],
		logs: yield* logRecorder,
		lookups: [],
		loopback: true,
		minimumLogLevel: "Info",
		nativeSpans: [],
		process: Layer.empty,
		reported: [],
		routes: Layer.empty,
		rpcPath: "/rpc",
		runtimeLifecycle: [],
		url: "",
	};
	return host;
});

export function runtimeOf(state: HostState) {
	if (state.runtime === undefined) {
		throw new Error("The app host has not been constructed");
	}
	return state.runtime;
}
export function io<A>(action: () => Promise<A>) {
	return Effect.tryPromise({ catch: (error) => error, try: action });
}

// The application form lists its sensitive names in appHost's own config and returns the rest of the host config from its application Effect.
export function applicationConfig(state: HostState) {
	const { sensitiveKeys, ...served } = state.config;
	return { listed: sensitiveKeys === undefined ? {} : { sensitiveKeys }, served };
}

export function databaseOf(state: HostState) {
	if (state.database === undefined) {
		throw new Error("Use the PostgreSQL host kit for database stories");
	}
	return state.database;
}
