import { Effect, Option, Scope } from "effect";
import { WorkerRelease } from "@shivaedev/sql/worker-release/service.ts";
import type { PgBossClient } from "#server/adapters/client.ts";
import { registerJobs } from "#server/adapters/register.ts";
import { retireJobs } from "#server/adapters/retireJobs.ts";
import type { JobRegistration } from "#server/definition.ts";
import { toPgBossError } from "#server/error.ts";
import type { PgBoss } from "#server/PgBoss.ts";
import { queueOf } from "#server/queueOf.ts";

// One line per client: the modules of a process share its client and register their workers in separate jobs Layers.
const announced = new WeakSet<PgBossClient>();

function announceReady(client: PgBossClient, workers: number) {
	return Effect.suspend(() => {
		if (workers === 0 || announced.has(client)) {
			return Effect.void;
		}
		announced.add(client);
		return Effect.logInfo("Worker ready to take jobs");
	});
}

export const registerReleasedJobs = Effect.fnUntraced(function* <R>(
	client: PgBossClient,
	jobs: readonly JobRegistration<R>[],
	schema: string,
	retired: readonly string[] = [],
) {
	const context = yield* Effect.context<R | PgBoss>();
	const signal = yield* Effect.serviceOption(WorkerRelease);
	const workers = jobs.filter((job) => job._tag !== "QueueDefinition");
	const scope = yield* Effect.scope;
	const register = retireJobs(client, jobs, retired).pipe(
		Effect.andThen(registerJobs(client, jobs, schema, true)),
		Effect.provideService(Scope.Scope, scope),
	);
	if (Option.isNone(signal) || (workers.length === 0 && retired.length === 0)) {
		yield* register;
		return yield* announceReady(client, workers.length);
	}
	yield* registerJobs(client, jobs, schema, false);
	let working = false;
	let paused = false;
	yield* signal.value.register((active) =>
		Effect.gen(function* () {
			if (active) {
				// Some workers may run although the start failed, and stopping must reach them.
				working = true;
				yield* register;
				if (paused) {
					yield* Effect.logInfo("Workers resumed for database release");
				}
				yield* announceReady(client, workers.length);
			} else if (working) {
				yield* Effect.tryPromise({
					catch: (error) => toPgBossError("register", error),
					try: () => Promise.all(workers.map((job) => client.offWork(queueOf(job).name))),
				});
				working = false;
				paused = true;
				yield* Effect.logInfo("Workers paused: another release owns the database, or the database is away");
			}
		}).pipe(Effect.provide(context)),
	);
});
