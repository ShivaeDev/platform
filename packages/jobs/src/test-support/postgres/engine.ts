import { Cause, Context, Deferred, Effect, Exit, Layer, Option, Redacted, References, Scope } from "effect";
import { PgBoss } from "pg-boss";
import { WorkerRelease } from "@shivaedev/sql/worker-release/service.ts";
import { makePgBossTesting } from "@shivaedev/test-kits/jobs/testing.ts";
import type { PgBossClient } from "#server/adapters/client.ts";
import { registrationName } from "#server/adapters/register.ts";
import type { JobRegistration } from "#server/definition.ts";
import { PgBossInspection } from "#server/inspection/service.ts";
import { JobsClientFactory } from "#server/JobsClientFactory.ts";
import { makePgBoss, type PgBossOptions, pgBossLayer } from "#server/service.ts";
import { failureOf } from "#test/failureOf.ts";
import { type Observation, observed } from "#test/postgres/clientObservers.ts";
import { connectionStringFor } from "#test/postgres/connectionStringFor.ts";
import type { DatabaseEngine, Runtime } from "#test/postgres/databaseEngine.ts";
import { underRuntime } from "#test/postgres/runtimeLogs.ts";
import { Jobs, notifyWork, type Registration, registrations, untilWork } from "#test/workers.ts";

const MoreJobs = makePgBoss("@test/MoreJobs");

export type StartOptions = Omit<PgBossOptions, "connectionString"> &
	Observation & {
		readonly retired?: readonly string[];
		readonly queueNames?: readonly string[];
		readonly controller?: "none";
		readonly finalizesInParallel?: true;
		readonly moreWorkers?: readonly Registration[];
		readonly sslMode?: "require";
		readonly startsUnderLogAnnotations?: Readonly<Record<string, string>>;
	};

export function provided<A, E, R>(engine: DatabaseEngine, runtime: string, effect: Effect.Effect<A, E, R>) {
	const release = engine.release;
	const logged = underRuntime(runtime, effect).pipe(
		Effect.provide(engine.logs.layer),
		Effect.provideService(References.MinimumLogLevel, "Debug"),
		Effect.withTracer(engine.trace.tracer),
	);
	return release === undefined ? logged : Effect.provideService(logged, WorkerRelease, release.service);
}

function jobsLayer(
	engine: DatabaseEngine,
	jobs: readonly JobRegistration<Context.Service.Identifier<typeof Jobs>>[],
	{ moreWorkers, queueNames, retired }: StartOptions,
) {
	const service = queueNames === undefined ? Jobs : makePgBoss(Jobs.key, queueNames);
	const layer = service.layer({ jobs, ...(retired === undefined ? {} : { retired }) });
	return moreWorkers === undefined ? layer : Layer.provideMerge(MoreJobs.layer({ jobs: registrations(engine.work, moreWorkers) }), layer);
}

export const startRuntime = Effect.fnUntraced(function* (
	engine: DatabaseEngine,
	name: string,
	jobs: readonly Registration[],
	options: StartOptions = {},
) {
	const {
		retired: _retired,
		queueNames: _queueNames,
		controller,
		finalizesInParallel,
		moreWorkers: _moreWorkers,
		sslMode,
		startsUnderLogAnnotations,
		handsBatchesOver,
		...layerOptions
	} = options;
	const story = yield* Scope.Scope;
	const scope = yield* Scope.fork(story, finalizesInParallel === true ? "parallel" : "sequential");
	const testing = controller === "none" ? undefined : makePgBossTesting({});
	const factory = testing?.clientFactory ?? (yield* JobsClientFactory);
	let client: PgBossClient | undefined;
	const registered = registrations(engine.work, jobs);
	const clientLayer = pgBossLayer({ connectionString: connectionStringFor(engine.url, name, sslMode), ...layerOptions }).pipe(
		Layer.provide(
			Layer.succeed(JobsClientFactory, (construct) => {
				client = observed(engine, factory({ ...construct, clock: engine.clock }), { handsBatchesOver });
				return client;
			}),
		),
	);
	const layer = Layer.mergeAll(jobsLayer(engine, registered, options), PgBossInspection.layer).pipe(Layer.provide(clientLayer));

	const built = yield* provided(engine, name, Layer.buildWithScope(layer, scope)).pipe(
		Effect.annotateLogs(startsUnderLogAnnotations ?? {}),
		Effect.exit,
	);
	if (Exit.isFailure(built) || client === undefined) {
		const error = Exit.isFailure(built) ? Option.getOrUndefined(Cause.findErrorOption(built.cause)) : undefined;
		engine.startupMessages.set(name, error === undefined ? "died" : String(error));
		engine.startups.set(name, error === undefined ? "died" : failureOf(error));
		return;
	}
	// Held work is let go when the story ends, not when the runtime stops, so a story can watch a stop wait for it.
	yield* Scope.addFinalizer(
		story,
		Effect.forEach(engine.work.gates.values(), ({ opened }) => Deferred.succeed(opened, undefined), { discard: true }),
	);
	if (testing !== undefined) {
		yield* Scope.provide(announceJobChanges(engine).pipe(Effect.provide(built.value)), scope);
	}
	engine.startups.set(name, "started");
	engine.runtimes.set(name, {
		client,
		inspection: Context.get(built.value, PgBossInspection),
		jobs: Context.get(built.value, Jobs),
		queues: registered.map(registrationName),
		stop: provided(engine, name, Scope.close(scope, Exit.void)),
		testing,
	});
});

export function runningIn(engine: DatabaseEngine, name: string): Runtime {
	const found = engine.runtimes.get(name);
	if (found === undefined) {
		throw new Error(`${name} is not running: ${engine.startups.get(name) ?? "it never started"}`);
	}
	return found;
}

export function anyRuntime(engine: DatabaseEngine): Runtime {
	const found = [...engine.runtimes.values()].at(-1);
	if (found === undefined) {
		throw new Error("No jobs runtime is running");
	}
	return found;
}

export const admin = Effect.fnUntraced(function* (engine: DatabaseEngine) {
	if (engine.admin !== undefined) {
		return engine.admin;
	}
	const client = new PgBoss({ clock: engine.clock, connectionString: Redacted.value(engine.url), schedule: false, supervise: false });
	client.on("error", (error) =>
		Effect.runSync(underRuntime("administrator", Effect.logError(error.message)).pipe(Effect.provide(engine.logs.layer))),
	);
	engine.admin = client;
	yield* Effect.acquireRelease(
		Effect.promise(() => client.start()),
		() => Effect.promise(() => client.stop()),
	);
	return client;
});

// Reads that wait for stored jobs run again on the work log's changes, so every committed job change is announced there too.
const announceJobChanges = Effect.fnUntraced(function* (engine: DatabaseEngine) {
	const changes = yield* (yield* PgBossInspection).changes();
	let revision = yield* changes.revision;
	yield* Effect.forkScoped(
		Effect.gen(function* () {
			while (true) {
				revision = yield* changes.waitForChange(revision);
				notifyWork(engine.work);
			}
		}),
	);
});

export function until<A, R>(
	engine: DatabaseEngine,
	description: string,
	read: Effect.Effect<A | undefined, unknown, R>,
): Effect.Effect<A, unknown, R> {
	const poll = Effect.gen(function* () {
		while (true) {
			const seen = engine.work.revision();
			const value = yield* read;
			if (value !== undefined) {
				return value;
			}
			yield* untilWork(engine.work, () => (engine.work.revision() === seen ? undefined : true));
		}
	});
	return poll.pipe(Effect.timeoutOrElse({ duration: "20 seconds", orElse: () => Effect.die(new Error(`Gave up waiting until ${description}`)) }));
}

export function labelOf(engine: DatabaseEngine, id: string | null | undefined): string {
	return id === null || id === undefined ? "none" : (engine.labels.get(id) ?? id);
}

export function errorOf(output: unknown): string {
	if (typeof output !== "object" || output === null) {
		return output === null || output === undefined ? "none" : String(output);
	}
	const fields = new Map(Object.entries(output));
	const tag = fields.get("_tag");
	const detail = fields.get("message") ?? fields.get("reason");
	if (typeof tag === "string") {
		return typeof detail === "string" && detail !== "" ? `${tag}: ${detail}` : tag;
	}
	if (typeof detail === "string") {
		return detail;
	}
	const value = fields.get("value");
	return value === undefined ? JSON.stringify(output) : errorOf(value);
}
