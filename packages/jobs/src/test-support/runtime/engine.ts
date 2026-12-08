import { Cause, type Clock, Context, Effect, Exit, Layer, Option, Redacted, References, Scope } from "effect";
import type { ConstructorOptions } from "pg-boss";
import type { LogRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import type { SpanRecorder } from "@shivaedev/test-story/server/spanRecorder.ts";
import type { PgBossClientFactory } from "#server/adapters/client.ts";
import { PgBossError } from "#server/error.ts";
import { JobsClientFactory } from "#server/JobsClientFactory.ts";
import { PgBoss } from "#server/PgBoss.ts";
import { type PgBossLayerOptions, type PgBossOptions, type PgBossService, pgBossLayer } from "#server/service.ts";
import { failureOf } from "#test/failureOf.ts";
import { FakeClient } from "#test/fakeClient.ts";
import { ApplicationLog, Jobs, type Registration, registrations, type WorkLog, workLog } from "#test/workers.ts";

export type Options = PgBossOptions & Partial<PgBossLayerOptions<readonly []>>;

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
	factory: PgBossClientFactory;
	readonly failureMessages: Map<string, string>;
	options: Options;
	readonly pending: Effect.Effect<void>[];
	readonly recorder: LogRecorder;
	returnedAfterDeadline: number;
	readonly runtimes: Map<string, RunningRuntime>;
	readonly startups: Map<string, string>;
	readonly trace: SpanRecorder;
	readonly work: WorkLog;
}

export function runtimeEngine(clock: Clock.Clock, trace: SpanRecorder, recorder: LogRecorder): RuntimeEngine {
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
		factory: () => client,
		failureMessages: new Map(),
		options: {},
		pending: [],
		recorder,
		returnedAfterDeadline: Number.NaN,
		runtimes: new Map(),
		startups: new Map(),
		trace,
		work: workLog(),
	};
}

// The redacting logger hands loggers a masked plain copy of a tagged error, so the tag marks a failure as well as the class.
function logMessage(message: unknown): unknown {
	return message instanceof PgBossError || (typeof message === "object" && message !== null && "_tag" in message) ? failureOf(message) : message;
}

export function loggedLines(engine: RuntimeEngine): { readonly level: string; readonly message: unknown }[] {
	return engine.recorder.logs.map(({ level, message }) => ({ level, message: logMessage(message) }));
}

export function described(value: unknown): unknown {
	return Option.isOption(value) ? Option.getOrElse(value, () => "nothing") : value;
}

export function provided<A, E, R>(engine: RuntimeEngine, effect: Effect.Effect<A, E, R>) {
	const ambient =
		engine.callerClient === undefined
			? effect
			: effect.pipe(Effect.provideService(PgBoss, { client: engine.callerClient, schema: "caller", stop: undefined }));
	return ambient.pipe(
		Effect.provide(engine.recorder.layer),
		Effect.provideService(References.MinimumLogLevel, "Debug"),
		Effect.provideService(ApplicationLog, (line) => engine.applicationLog.push(line)),
		Effect.withTracer(engine.trace.tracer),
	);
}

export const startRuntime = Effect.fnUntraced(function* (engine: RuntimeEngine, name: string, jobs: readonly Registration[], options: Options = {}) {
	const scope = yield* Scope.fork(yield* Scope.Scope);
	const { jobs: _jobs, ...settings } = { ...engine.options, ...options };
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
	const layer = Jobs.layer({ jobs: registrations(engine.work, jobs) }).pipe(Layer.provide(clientLayer));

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
