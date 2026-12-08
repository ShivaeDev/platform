import { Cause, type Clock, Context, Deferred, Effect, Exit, Layer, Logger, Option, Redacted, References, Scope } from "effect";
import type { ConstructorOptions } from "pg-boss";
import type { SpanRecorder } from "@shivaedev/test-story/server/spanRecorder.ts";
import type { PgBossClientFactory } from "#server/adapters/client.ts";
import { PgBossError } from "#server/error.ts";
import { JobsClientFactory } from "#server/JobsClientFactory.ts";
import { PgBoss } from "#server/PgBoss.ts";
import { type PgBossLayerOptions, type PgBossOptions, type PgBossService, pgBossLayer } from "#server/service.ts";
import { failureOf } from "#test/failureOf.ts";
import { FakeClient } from "#test/fakeClient.ts";
import { ApplicationLog, Jobs, type Registration, registrations, type WorkLog, workLog } from "#test/workers.ts";

export type Options = PgBossOptions & Partial<PgBossLayerOptions<readonly [], ApplicationLog>>;

export interface Fetched {
	readonly data?: unknown;
	readonly expireInSeconds?: number;
	readonly id: string;
	readonly retryCount?: number;
	readonly startedMillisAgo?: number;
}

interface RunningRuntime {
	readonly jobs: PgBossService;
	readonly stop: Effect.Effect<void>;
}

export interface RuntimeEngine {
	answered: unknown;
	readonly applicationLog: string[];
	batchAnswer: string;
	batchFailureMessage: string;
	callerClient: FakeClient | undefined;
	client: FakeClient;
	clientsConstructed: number;
	readonly errorReport: ReturnType<typeof errorReportState>;
	factory: PgBossClientFactory;
	readonly failureMessages: Map<string, string>;
	readonly logs: { readonly level: string; readonly message: unknown }[];
	options: Options;
	readonly pending: Effect.Effect<void>[];
	releaseStart: ((failure: unknown) => void) | undefined;
	reporting: boolean;
	returnedAfterDeadline: number;
	readonly runtimes: Map<string, RunningRuntime>;
	readonly startups: Map<string, string>;
	readonly trace: SpanRecorder;
	readonly work: WorkLog;
}

function errorReportState() {
	return {
		allowed: Deferred.makeUnsafe<void>(),
		finished: Deferred.makeUnsafe<void>(),
		started: Deferred.makeUnsafe<void>(),
		stopped: Deferred.makeUnsafe<void>(),
	};
}

export function runtimeEngine(clock: Clock.Clock, trace: SpanRecorder): RuntimeEngine {
	const client = new FakeClient();
	client.now = () => clock.currentTimeMillisUnsafe();
	return {
		answered: undefined,
		applicationLog: [],
		batchAnswer: "not delivered",
		batchFailureMessage: "no failure",
		callerClient: undefined,
		client,
		clientsConstructed: 0,
		errorReport: errorReportState(),
		factory: () => client,
		failureMessages: new Map(),
		logs: [],
		options: {},
		pending: [],
		releaseStart: undefined,
		reporting: false,
		returnedAfterDeadline: Number.NaN,
		runtimes: new Map(),
		startups: new Map(),
		trace,
		work: workLog(),
	};
}

function logMessage(message: unknown): unknown {
	const single = Array.isArray(message) && message.length === 1 ? message[0] : message;
	// The redacting logger hands loggers a masked plain copy of a tagged error, so the tag marks a failure as well as the class.
	return single instanceof PgBossError || (typeof single === "object" && single !== null && "_tag" in single) ? failureOf(single) : single;
}

export function described(value: unknown): unknown {
	return Option.isOption(value) ? Option.getOrElse(value, () => "nothing") : value;
}

export function provided<A, E, R>(engine: RuntimeEngine, effect: Effect.Effect<A, E, R>) {
	const logger = Logger.layer([Logger.make(({ logLevel, message }) => engine.logs.push({ level: logLevel, message: logMessage(message) }))]);
	const ambient =
		engine.callerClient === undefined
			? effect
			: effect.pipe(Effect.provideService(PgBoss, { client: engine.callerClient, reused: false, schema: "caller", stop: undefined }));
	return ambient.pipe(
		Effect.provide(logger),
		Effect.provideService(References.MinimumLogLevel, "Debug"),
		Effect.provideService(ApplicationLog, (line) => engine.applicationLog.push(line)),
		Effect.withTracer(engine.trace.tracer),
	);
}

export const startRuntime = Effect.fnUntraced(function* (engine: RuntimeEngine, name: string, jobs: readonly Registration[], options: Options = {}) {
	const scope = yield* Scope.fork(yield* Scope.Scope);
	const { jobs: _jobs, onError, ...settings } = { ...engine.options, ...options };
	const clientLayer = pgBossLayer({
		connectionString: Redacted.make("postgresql://fake"),
		schema: "jobs_fake",
		...settings,
	}).pipe(
		Layer.provide(
			Layer.succeed(JobsClientFactory, (clientOptions: ConstructorOptions) => {
				engine.clientsConstructed += 1;
				return engine.factory(clientOptions);
			}),
		),
	);
	const layer = Jobs.layer({
		jobs: registrations(engine.work, jobs),
		...(onError === undefined ? {} : { onError }),
		...(engine.reporting
			? { onError: (error: Error) => Effect.flatMap(ApplicationLog, (note) => Effect.sync(() => note(`onError: ${error.message}`))) }
			: {}),
	}).pipe(Layer.provide(clientLayer));

	const built = yield* provided(engine, Layer.buildWithScope(layer, scope)).pipe(Effect.exit);
	if (Exit.isFailure(built)) {
		const error = Option.getOrUndefined(Cause.findErrorOption(built.cause));
		const failure = error ?? Cause.squash(built.cause);
		engine.startups.set(name, error === undefined ? "died" : failureOf(error));
		engine.failureMessages.set(name, failure instanceof Error ? failure.message : String(failure));
		return;
	}
	engine.startups.set(name, "started");
	engine.runtimes.set(name, { jobs: Context.get(built.value, Jobs), stop: provided(engine, Scope.close(scope, Exit.void)) });
});

export function runningIn(engine: RuntimeEngine, name: string) {
	const found = engine.runtimes.get(name);
	if (found === undefined) {
		throw new Error(`${name} is not running: ${engine.startups.get(name) ?? "it never started"}`);
	}
	return found;
}
