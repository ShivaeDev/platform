import { Effect, type Schema } from "effect";
import { SqlClient } from "effect/sql";
import type { JobInsert } from "pg-boss";
import type { QueueDefinition } from "#server/definition.ts";
import { pgBossSchema } from "#server/schema.ts";
import { serverTlsAbsent } from "#test/postgres/connections.ts";
import { database } from "#test/postgres/database.ts";
import type { StoryPayload } from "#test/postgres/databaseEngine.ts";
import { admin, runningIn, type StartOptions, startRuntime } from "#test/postgres/engine.ts";
import { passTime } from "#test/postgres/timeVerbs.ts";
import { type Enqueue, enqueueAs, failAsAnOlderWriter, idOf } from "#test/postgres/verbs.ts";
import { waitingVerbs } from "#test/postgres/waitingVerbs.ts";
import type { Registration } from "#test/workers.ts";

const started = Effect.fnUntraced(function* (
	engine: Parameters<typeof startRuntime>[0],
	name: string,
	jobs: readonly Registration[],
	options?: StartOptions,
) {
	yield* startRuntime(engine, name, jobs, options);
	const answer = engine.startups.get(name);
	if (answer !== "started") {
		return yield* Effect.die(new Error(`${name} did not start: ${answer}`));
	}
});

export function installed(schema: string) {
	return database.trait("database", `the jobs schema is installed into ${schema}`, ({ sql }) =>
		pgBossSchema({ schema }).apply.pipe(Effect.provideService(SqlClient.SqlClient, sql)),
	);
}

export function running(name: string, jobs: readonly Registration[] = [], options?: StartOptions) {
	return database.trait("runtime", `${name} runs the jobs runtime`, (engine) => started(engine, name, jobs, options));
}

export function joined(name: string, jobs: readonly Registration[] = [], options?: StartOptions) {
	return database.trait("jobs", `${name} has since started the jobs runtime`, (engine) => started(engine, name, jobs, options));
}

export function stoppedAfterwards(name: string) {
	return database.trait("afterwards", `${name} has stopped since`, function* (engine) {
		yield* runningIn(engine, name).stop;
		engine.runtimes.delete(name);
	});
}

export interface EnqueuedBy extends Enqueue {
	readonly by?: string;
}

export function enqueued<const TPayload extends StoryPayload>(
	queue: QueueDefinition<string, TPayload>,
	payload: Schema.Schema.Type<TPayload>,
	{ by: name = "app", ...options }: EnqueuedBy,
) {
	return database.trait("jobs", `${name} enqueued ${options.as}`, function* (engine) {
		yield* enqueueAs(engine, name, queue, payload, options);
		if (engine.answered !== options.as) {
			return yield* Effect.die(new Error(`${options.as} was not enqueued: ${String(engine.answered)}`));
		}
	});
}

export function failedByAnOlderWriter(as: string, output: object) {
	return database.trait("jobs", `an older pg-boss writer failed ${as} with its own failure output`, (engine) =>
		failAsAnOlderWriter(engine, as, output),
	);
}

export function enqueuedUntil<const TPayload extends StoryPayload>(
	queue: QueueDefinition<string, TPayload>,
	payload: Schema.Schema.Type<TPayload>,
	{ by: name = "app", ...options }: EnqueuedBy,
	state: "completed" | "failed",
) {
	return database.trait("jobs", `${name} enqueued ${options.as}, which has ${state}`, function* (engine) {
		yield* enqueueAs(engine, name, queue, payload, options);
		yield* waitingVerbs(engine, () => undefined).untilJob(options.as, state);
	});
}

export function reached(as: string, state: "active" | "completed" | "failed" | "retry") {
	return database.trait("jobs", `${as} is ${state}`, (engine) => waitingVerbs(engine, () => undefined).untilJob(as, state));
}

export function waiting(gate: string, line = `a job waits at the ${gate} gate`) {
	return database.trait("jobs", line, (engine) => waitingVerbs(engine, () => undefined).untilWaiting(gate));
}

export function storedTogether<const TPayload extends StoryPayload>(
	queue: QueueDefinition<string, TPayload>,
	rows: readonly (JobInsert<TPayload["Encoded"]> & { readonly as: string })[],
) {
	return database.trait("database", `pg-boss already stores ${rows.map(({ as }) => as).join(", ")} in ${queue.name}`, function* (engine) {
		const client = yield* admin(engine);
		const ids = yield* Effect.promise(async () => {
			for (const deadLetter of new Set(rows.flatMap((row) => (row.deadLetter === undefined ? [] : [row.deadLetter])))) {
				await client.createQueue(deadLetter);
			}
			await client.createQueue(queue.name, queue.queueOptions);
			return client.insert(
				queue.name,
				rows.map(({ as: _label, ...row }) => row),
				{ returnId: true },
			);
		});
		for (const [index, row] of rows.entries()) {
			const id = ids?.[index];
			if (id === undefined) {
				return yield* Effect.die(new Error(`pg-boss stored no id for ${row.as}`));
			}
			engine.labels.set(id, row.as);
			engine.jobs.set(row.as, { id, queue });
		}
	});
}

export function deletedOutside(...queues: readonly string[]) {
	return database.trait("afterwards", `an operator deleted ${queues.join(" and ")} through pg-boss directly`, function* (engine) {
		const client = yield* admin(engine);
		for (const queue of queues) {
			yield* Effect.promise(() => client.deleteQueue(queue));
		}
	});
}

export function enqueuedEarlier<const TPayload extends StoryPayload>(
	queue: QueueDefinition<string, TPayload>,
	payload: Schema.Schema.Type<TPayload>,
	options: Enqueue,
) {
	return database.trait("database", `a producer that has stopped since enqueued ${options.as}`, function* (engine) {
		yield* started(engine, "earlier producer", [queue]);
		yield* enqueueAs(engine, "earlier producer", queue, payload, options);
		yield* runningIn(engine, "earlier producer").stop;
		engine.runtimes.delete("earlier producer");
	});
}

export const noServerTls = database.trait("database", "the shared PostgreSQL serves no TLS", serverTlsAbsent);

export interface Holdings {
	readonly active: number;
	readonly failed: number;
	readonly later: number;
	readonly ready: number;
}

export function holds(queue: Pick<QueueDefinition, "name">, { active, failed, later, ready }: Holdings) {
	const line = `pg-boss holds ${failed} failed, ${active} active, ${ready} ready and ${later} later ${queue.name} jobs`;
	return database.trait("jobs", line, function* (engine) {
		const client = yield* admin(engine);
		yield* Effect.promise(async () => {
			for (let index = 0; index < failed; index += 1) {
				await client.send(queue.name, {});
			}
			const claimed = await client.fetch(queue.name, { batchSize: failed, includeMetadata: true });
			await client.fail(queue.name, claimed, new Error("Retained health failure"));
			for (let index = 0; index < active; index += 1) {
				await client.send(queue.name, {});
			}
			await client.fetch(queue.name, { batchSize: active });
			for (let index = 0; index < ready + later; index += 1) {
				await client.send(queue.name, {}, index < ready ? {} : { startAfter: 3600 });
			}
		});
	});
}

export function deferred(queue: Pick<QueueDefinition, "name">, count: number, name = "app") {
	return database.trait("jobs", `${name} holds ${count} deferred ${queue.name} job${count === 1 ? "" : "s"}`, (engine) =>
		waitingVerbs(engine, () => undefined).untilDeferred(name, queue, count),
	);
}

export function deferredDaily(queue: Pick<QueueDefinition, "name">, days: number, name: string) {
	return database.trait("jobs", `${name} deferred the ${queue.name} job to the next day, ${days} days in a row`, function* (engine) {
		const { untilAttempts, untilDeferred } = waitingVerbs(engine, () => undefined);
		for (let day = 1; day <= days; day += 1) {
			yield* untilAttempts(queue, day);
			yield* untilDeferred(name, queue, 1);
			if (day < days) {
				yield* passTime(engine, "1 day");
			}
		}
	});
}

export function claimTimedOut(as: string) {
	return database.trait("afterwards", `another worker claimed ${as} once it was due and never finished it`, function* (engine) {
		const client = yield* admin(engine);
		const { id, queue } = idOf(engine, as);
		yield* passTime(engine, "1 day");
		const [claim] = yield* Effect.promise(() => client.fetch(queue.name));
		if (claim?.id !== id) {
			return yield* Effect.die(new Error(`${as} was not available to claim`));
		}
		yield* passTime(engine, claim.expireInSeconds * 1000 + 1);
		yield* Effect.promise(() => client.supervise(queue.name));
	});
}

export function claimedByVanishedWorker(as: string) {
	return database.trait("jobs", `a worker process claimed ${as} and vanished without a word`, function* (engine) {
		const client = yield* admin(engine);
		const { id, queue } = idOf(engine, as);
		const [claim] = yield* Effect.promise(() => client.fetch(queue.name));
		if (claim?.id !== id) {
			return yield* Effect.die(new Error(`${as} was not available to claim`));
		}
	});
}

export function databaseTimeAt(date: string) {
	return database.trait("database", `PostgreSQL's jobs clock is at ${date}`, (engine) =>
		Effect.promise(() => engine.clock.setTime(Date.parse(date))),
	);
}
