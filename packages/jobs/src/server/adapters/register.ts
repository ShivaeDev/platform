import { Effect, Scope } from "effect";
import type { PgBossClient } from "#server/adapters/client.ts";
import { ensureQueue } from "#server/adapters/ensureQueue.ts";
import { registerWorker } from "#server/adapters/registerWorker.ts";
import type { JobRegistration, ScheduledWorker } from "#server/definition.ts";
import { PgBossQueueOptionsError, toPgBossError } from "#server/error.ts";
import { queueOf } from "#server/queueOf.ts";
import { runQueueWorker } from "#server/runQueueWorker.ts";

const prepareQueues = Effect.fnUntraced(function* (client: PgBossClient, registrations: readonly JobRegistration[]) {
	for (const registration of registrations) {
		const definition = queueOf(registration);
		yield* ensureQueue(client, definition.name, definition.queueOptions).pipe(
			Effect.mapError((error) => (error instanceof PgBossQueueOptionsError ? error : toPgBossError("register", error, definition.name))),
		);
	}
});

const registerSchedule = Effect.fnUntraced(function* <R>(client: PgBossClient, worker: ScheduledWorker<R>, schema: string) {
	const { schedule } = worker;
	yield* registerWorker(client, schedule.name, schedule.workerOptions, () => worker.effect, schema);
	yield* Effect.tryPromise({
		catch: (error) => toPgBossError("register", error, schedule.name),
		try: () => client.schedule(schedule.name, schedule.cron, null, { ...schedule.scheduleOptions, missed: "once" }),
	});
});

export function registrationNames(registrations: readonly JobRegistration[]): readonly string[] {
	const names = registrations.map((registration) => queueOf(registration).name);
	if (new Set(names).size !== names.length) {
		throw new TypeError("pg-boss job names must be unique");
	}
	return names;
}

export const registerJobs = Effect.fnUntraced(function* <R>(
	client: PgBossClient,
	registrations: readonly JobRegistration<R>[],
	schema: string,
	startWorkers = true,
) {
	const scope = yield* Scope.fork(yield* Effect.scope, "parallel");
	yield* Effect.try({ catch: (error) => toPgBossError("register", error), try: () => registrationNames(registrations) });
	yield* prepareQueues(client, registrations);
	if (!startWorkers) {
		return;
	}
	for (const registration of registrations) {
		if (registration._tag === "QueueWorker") {
			const { name, workerOptions } = registration.queue;
			yield* registerWorker(client, name, workerOptions, (job) => runQueueWorker(registration, job), schema).pipe(
				Effect.provideService(Scope.Scope, scope),
			);
		} else if (registration._tag === "ScheduledWorker") {
			yield* registerSchedule(client, registration, schema).pipe(Effect.provideService(Scope.Scope, scope));
		}
	}
});
