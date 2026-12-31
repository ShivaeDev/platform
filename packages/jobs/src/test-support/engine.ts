import { Cause, type Context, Effect, Exit, Layer, Option, Predicate, Redacted, References, type Schema, Scope } from "effect";
import { type ConstructorOptions, TestClock as PgBossClock, PgBoss as PgBossDriver } from "pg-boss";
import { WorkerRelease } from "@shivaedev/sql/worker-release/service.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { observeUntil } from "@shivaedev/test-sql/server/observeUntil.ts";
import { type LogRecorder, logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { spanRecorder } from "@shivaedev/test-story/server/spanRecorder.ts";
import type { JobPayloadSchema, JobQueue, JobRegistration, JobSchedule } from "#server/definition.ts";
import { PgBossInspection } from "#server/inspection/service.ts";
import { JobsClientFactory } from "#server/JobsClientFactory.ts";
import type { PgBoss } from "#server/PgBoss.ts";
import { queueLayer } from "#server/queueLayer.ts";
import { type PgBossOptions, pgBossLayer } from "#server/service.ts";
import { workerLayer } from "#server/workerLayer.ts";
import { type Attempt, type CurrentAttempt, gateKeeper, recorded } from "#test/attempts.ts";
import { failureOf } from "#test/failureOf.ts";
import { StoredJobs } from "#test/layer.ts";

export interface StoryPayload extends JobPayloadSchema {
	readonly DecodingServices: never;
	readonly EncodingServices: never;
}

export interface NamedQueue {
	readonly name: string;
	readonly schema: StoryPayload | typeof Schema.Null;
}

export type Reads = string | PgBoss | Context.Service.Identifier<typeof PgBossInspection>;

interface Runtime {
	readonly client: PgBossDriver;
	readonly services: Context.Context<Reads>;
	readonly stop: Effect.Effect<void>;
}

class WatchedClock extends PgBossClock {
	readonly delays: number[] = [];

	override setTimeout(...[wake, millis]: Parameters<PgBossClock["setTimeout"]>): ReturnType<PgBossClock["setTimeout"]> {
		this.delays.push(millis);
		return super.setTimeout(wake, millis);
	}
}

export const makeEngine = Effect.gen(function* () {
	yield* (yield* StoredJobs).clear;
	const { url } = yield* PostgresTestDatabase;
	const scope = yield* Effect.scope;
	const attempts: Attempt[] = [];
	const clock = new WatchedClock(yield* Effect.clockWith((story) => story.currentTimeMillis));
	const clients = { created: 0, stopped: 0 };
	const administrator = Effect.acquireRelease(
		Effect.promise(() => {
			const client = new PgBossDriver({ clock, connectionString: Redacted.value(url), schedule: false, supervise: false });
			client.on("error", () => undefined);
			return client.start();
		}),
		(client) => Effect.promise(() => client.stop()),
	);
	return {
		admin: yield* Effect.cached(Scope.provide(administrator, scope)),
		attempts,
		clients,
		clock,
		gates: gateKeeper(),
		jobs: new Map<string, { readonly id: string; readonly queue: NamedQueue }>(),
		logs: new Map<string, LogRecorder>(),
		observed: (options: ConstructorOptions) => {
			const client = new PgBossDriver({ ...options, clock });
			clients.created += 1;
			client.on("stopped", () => {
				clients.stopped += 1;
			});
			return client;
		},
		release: Option.none<Context.Service.Shape<typeof WorkerRelease>>(),
		runtimes: new Map<string, Runtime>(),
		scope,
		trace: yield* spanRecorder,
		url,
	};
});

export type Engine = Effect.Success<typeof makeEngine>;

export type Registration = JobRegistration<string | CurrentAttempt> | ((JobQueue<StoryPayload> | JobSchedule) & JobRegistration["queue"]);

export interface StartOptions extends Omit<PgBossOptions, "connectionString"> {
	readonly annotations?: Readonly<Record<string, string>>;
	readonly retired?: readonly string[];
	readonly sslMode?: "require";
}

export function answer<A, E, R>(effect: Effect.Effect<A, E, R>) {
	return Effect.match(effect, {
		onFailure: failureOf,
		onSuccess: (value): unknown => {
			const said = Option.isOption(value) ? Option.getOrElse(value, () => "nothing") : value;
			return said ?? "done";
		},
	});
}

export const startRuntime = Effect.fnUntraced(function* (engine: Engine, name: string, jobs: readonly Registration[], options: StartOptions = {}) {
	const { annotations = {}, retired = [], sslMode, ...client } = options;
	const address = new URL(Redacted.value(engine.url));
	if (sslMode !== undefined) {
		address.searchParams.set("sslmode", sslMode);
	}
	const logs = engine.logs.get(name) ?? (yield* Scope.provide(logRecorder, engine.scope));
	engine.logs.set(name, logs);
	function inside<A, E, R>(effect: Effect.Effect<A, E, R>) {
		const traced = effect.pipe(
			Effect.provide(logs.layer),
			Effect.provideService(References.MinimumLogLevel, "Debug"),
			Effect.withTracer(engine.trace.tracer),
		);
		return Option.match(engine.release, { onNone: () => traced, onSome: (release) => Effect.provideService(traced, WorkerRelease, release) });
	}
	const scope = yield* Scope.fork(engine.scope);
	const works = jobs.flatMap((job) => ("run" in job && "queue" in job ? [recorded(engine.attempts, engine.gates, job)] : []));
	const stores = jobs.flatMap((job) => ("queue" in job ? [] : [{ queue: job, run: () => Effect.never }]));
	let started: PgBossDriver | undefined;
	const layer = Layer.merge(workerLayer(works, { retired }).pipe(Layer.provideMerge(queueLayer([...works, ...stores]))), PgBossInspection.layer).pipe(
		Layer.provideMerge(pgBossLayer({ connectionString: Redacted.make(address.toString()), ...client })),
		Layer.provide(
			Layer.succeed(JobsClientFactory, (construct) => {
				started = engine.observed(construct);
				return started;
			}),
		),
	);
	const built = yield* inside(Layer.buildWithScope(layer, scope)).pipe(Effect.annotateLogs(annotations), Effect.exit);
	if (Exit.isFailure(built) || started === undefined) {
		return Exit.isFailure(built) ? failureOf(Cause.squash(built.cause)) : "no client was made";
	}
	// Held work is let go when the story ends, not when the runtime stops, so a story can watch a stop wait for it.
	yield* Scope.addFinalizer(engine.scope, engine.gates.openAll);
	engine.runtimes.set(name, { client: started, services: built.value, stop: inside(Scope.close(scope, Exit.void)) });
	return "started";
});

export function runningIn({ runtimes }: Engine, name: string): Runtime {
	const found = runtimes.get(name);
	if (found === undefined) {
		throw new Error(`${name} is not running`);
	}
	return found;
}

export function asks<A, E, R extends Reads>(engine: Engine, name: string, call: Effect.Effect<A, E, R>) {
	return Effect.suspend(() => {
		const logs = engine.logs.get(name);
		const asked = Effect.provideContext(call, runningIn(engine, name).services).pipe(Effect.withTracer(engine.trace.tracer));
		return logs === undefined ? asked : Effect.provide(asked, logs.layer);
	});
}

export function latestRuntime({ runtimes }: Engine) {
	return [...runtimes.keys()].at(-1) ?? "no runtime";
}

export function reader(engine: Engine) {
	const latest = engine.runtimes.get(latestRuntime(engine));
	return latest === undefined ? engine.admin : Effect.succeed(latest.client);
}

export function idOf({ jobs }: Engine, as: string) {
	const job = jobs.get(as);
	if (job === undefined) {
		throw new Error(`No job was enqueued as ${as}`);
	}
	return job;
}

export function labelOf({ jobs }: Engine, id: unknown) {
	return [...jobs].find(([, job]) => job.id === id)?.[0] ?? id;
}

export function until<A, E, R>(description: string, read: Effect.Effect<A | undefined, E, R>) {
	return observeUntil(read, Predicate.isNotUndefined, description, { stableReads: 1, within: "20 seconds" });
}

// On a stopped clock no worker polls, so a story that waits for a stored state wakes them all.
export function wakeWorkers({ runtimes }: Engine) {
	for (const { client } of runtimes.values()) {
		for (const { id } of client.getWipData()) {
			client.notifyWorker(id);
		}
	}
}
