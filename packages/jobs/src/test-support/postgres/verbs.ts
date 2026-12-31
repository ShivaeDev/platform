import { Deferred, Effect, Fiber, Option, type Schema, type Scope } from "effect";
import { SqlClient } from "effect/sql";
import type { JobWithMetadata, SendOptions } from "pg-boss";
import { transact } from "@shivaedev/sql/transact.ts";
import type { PgBossTesting } from "@shivaedev/test-kits/jobs/testing.ts";
import { retry } from "#server/adapters/retry.ts";
import { decodeJob } from "#server/decodeJobs.ts";
import type { QueueDefinition } from "#server/definition.ts";
import type { EnqueueOptions } from "#server/enqueueOptions.ts";
import type { PgBossError, PgBossPayloadError } from "#server/error.ts";
import { deadLetterQueueName } from "#server/health.ts";
import { PgBossInspection } from "#server/inspection/service.ts";
import type { Job } from "#server/job.ts";
import { failureOf } from "#test/failureOf.ts";
import type { JobRequest } from "#test/JobRequest.ts";
import type { DatabaseEngine, Runtime, StoryPayload } from "#test/postgres/databaseEngine.ts";
import { admin, provided, runningIn, type StartOptions, startRuntime } from "#test/postgres/engine.ts";
import { passTime } from "#test/postgres/timeVerbs.ts";
import type { Registration } from "#test/workers.ts";

type Tell = (line: string) => void;

export interface Enqueue extends Pick<EnqueueOptions, "startAfter"> {
	readonly as: string;
	readonly underSpan?: string;
}

function described(value: unknown): unknown {
	if (value === undefined) {
		return "done";
	}
	return Option.isOption(value) ? Option.getOrElse(value, () => "nothing") : value;
}

export function answer<A, E, R>(engine: DatabaseEngine, effect: Effect.Effect<A, E, R>) {
	return effect.pipe(
		Effect.match({ onFailure: failureOf, onSuccess: described }),
		Effect.flatMap((answered) =>
			Effect.sync(() => {
				engine.answered = answered;
			}),
		),
	);
}

export const enqueueAs = Effect.fnUntraced(function* <const TPayload extends StoryPayload>(
	engine: DatabaseEngine,
	name: string,
	queue: QueueDefinition<string, TPayload>,
	payload: Schema.Schema.Type<TPayload>,
	{ as, underSpan, ...options }: Enqueue,
) {
	// Submission order needs distinct millisecond timestamps even while the story clock is stopped.
	yield* passTime(engine, 1);
	const sending = Effect.provideContext(queue.enqueue(payload, options), runningIn(engine, name).services);
	const send = Effect.map(sending, (sent) => {
		if (Option.isSome(sent)) {
			engine.labels.set(sent.value, as);
			engine.jobs.set(as, { id: sent.value, queue });
			return as;
		}
		return "nothing";
	});
	return yield* answer(engine, provided(engine, name, underSpan === undefined ? send : send.pipe(Effect.withSpan(underSpan))));
});

export function idOf(engine: DatabaseEngine, as: string) {
	const job = engine.jobs.get(as);
	if (job === undefined) {
		throw new Error(`No job was enqueued as ${as}`);
	}
	return job;
}

export function withPayload<TJob extends { readonly data: Option.Option<unknown> }>(job: TJob) {
	return { ...job, data: Option.getOrElse(job.data, () => "does not fit the queue") };
}

export function readJob(runtime: Runtime, queue: { readonly name: string; readonly schema: StoryPayload | typeof Schema.Null }, id: string) {
	return Effect.map(Effect.flatMap(runtime.inspection.getJob(queue, id), decodeJob(queue)), Option.map(withPayload));
}

export function lookup(engine: DatabaseEngine, as: string) {
	return Effect.suspend((): Effect.Effect<Option.Option<Job<unknown>>, PgBossError | PgBossPayloadError, Scope.Scope> => {
		const job = idOf(engine, as);
		const runtime = [...engine.runtimes.values()].at(-1);
		if (runtime === undefined) {
			return Effect.flatMap(admin(engine), (client) => Effect.promise(() => client.getJobById(job.queue.name, job.id))).pipe(
				Effect.map(Option.fromNullishOr),
			);
		}
		return readJob(runtime, job.queue, job.id);
	});
}

export const failAsAnOlderWriter = Effect.fnUntraced(function* (engine: DatabaseEngine, as: string, output: object) {
	const client = yield* admin(engine);
	const { id, queue } = idOf(engine, as);
	yield* Effect.promise(() => client.fail(queue.name, id, output));
});

export const deadLetterSources = Effect.fnUntraced(function* (engine: DatabaseEngine, queue: string) {
	const client = yield* admin(engine);
	const copies = yield* Effect.promise(() => client.findJobs(deadLetterQueueName(queue)));
	return copies.map((copy: JobWithMetadata<unknown>) => engine.labels.get(copy.sourceId ?? "") ?? copy.sourceId ?? "no source");
});

export function testingOf(engine: DatabaseEngine, name: string): PgBossTesting {
	const testing = runningIn(engine, name).testing;
	if (testing === undefined) {
		throw new Error(`${name} runs without a testing controller`);
	}
	return testing;
}

export function runtimeVerbs(engine: DatabaseEngine, tell: Tell) {
	function ask<A, E>(name: string, request: string, call: JobRequest<A, E>) {
		tell(`${name} asks to ${request}`);
		return Effect.suspend(() => answer(engine, provided(engine, name, Effect.provideContext(call, runningIn(engine, name).services))));
	}
	return {
		adminSends: (queue: string, data: object | null, { as, ...options }: SendOptions & Pick<Enqueue, "as">) => {
			tell(`another producer sends ${as} to ${queue} through pg-boss directly`);
			return Effect.gen(function* () {
				const client = yield* admin(engine);
				const id = yield* Effect.promise(() => client.send(queue, data, options));
				if (id !== null) {
					engine.labels.set(id, as);
				}
			});
		},
		answered: () => Effect.sync(() => engine.answered),
		ask,
		asksInspection: <A, E>(name: string, request: string, call: (inspection: Runtime["inspection"]) => Effect.Effect<A, E>) =>
			ask(name, request, PgBossInspection.use(call)),
		countsAsAbandoned: (as: string) => {
			tell(`${as} counts as abandoned, as after a minute without the database`);
			return Effect.flatMap(admin(engine), (client) => {
				const { id, queue } = idOf(engine, as);
				return Effect.promise(() => client.fail(queue.name, id));
			});
		},
		enqueue: <const TPayload extends StoryPayload>(
			name: string,
			queue: QueueDefinition<string, TPayload>,
			payload: Schema.Schema.Type<TPayload>,
			options: Enqueue,
		) => {
			tell(`${name} enqueues ${options.as}${options.underSpan === undefined ? "" : ` under the ${options.underSpan} span`}`);
			return enqueueAs(engine, name, queue, payload, options);
		},
		enqueueInTransaction: <const TPayload extends StoryPayload>(
			name: string,
			queue: QueueDefinition<string, TPayload>,
			payload: Schema.Schema.Type<TPayload>,
			options: Enqueue,
			ending: "commits" | "rolls back",
		) => {
			tell(`${name} enqueues ${options.as} inside a SQL transaction that ${ending}`);
			const body = enqueueAs(engine, name, queue, payload, options).pipe(
				Effect.andThen(lookup(engine, options.as)),
				Effect.flatMap((job) =>
					Effect.sync(() => {
						engine.seenBeforeCommit = Option.isSome(job) ? job.value.state : "missing";
					}),
				),
				Effect.andThen(ending === "commits" ? Effect.void : Effect.fail("rolled back")),
			);
			return transact(body).pipe(Effect.provideService(SqlClient.SqlClient, engine.sql), Effect.ignore);
		},
		enqueueWhile: <const TPayload extends StoryPayload, E, R>(
			name: string,
			queue: QueueDefinition<string, TPayload>,
			payload: Schema.Schema.Type<TPayload>,
			options: Enqueue,
			meanwhile: Effect.Effect<unknown, E, R>,
		) => {
			tell(`${name} enqueues ${options.as} inside a SQL transaction that commits later`);
			return Effect.gen(function* () {
				const sent = yield* Deferred.make<void>();
				const commits = yield* Deferred.make<void>();
				const saving = yield* enqueueAs(engine, name, queue, payload, options).pipe(
					Effect.andThen(Deferred.succeed(sent, undefined)),
					Effect.andThen(Deferred.await(commits)),
					transact(),
					Effect.provideService(SqlClient.SqlClient, engine.sql),
					Effect.forkScoped,
				);
				yield* Deferred.await(sent);
				yield* meanwhile;
				tell("the transaction commits");
				yield* Deferred.succeed(commits, undefined);
				yield* Fiber.join(saving);
			});
		},
		failsAsAnOlderWriter: (as: string, output: object) => {
			tell(`an older pg-boss writer fails ${as} with its own failure output`);
			return failAsAnOlderWriter(engine, as, output);
		},
		monitorPasses: (...queues: readonly string[]) => {
			tell(`a pg-boss monitor pass refreshes ${queues.join(" and ")}`);
			return Effect.flatMap(admin(engine), (client) =>
				Effect.forEach(queues, (queue) => Effect.promise(() => client.supervise(queue)), { discard: true }),
			);
		},
		open: (gate: string) => {
			tell(`the ${gate} gate opens`);
			return Deferred.succeed(engine.work.gate(gate).opened, undefined);
		},
		retry: (name: string, as: string) => {
			tell(`${name} retries ${as}`);
			return Effect.suspend(() => {
				const job = idOf(engine, as);
				return answer(engine, provided(engine, name, Effect.provideContext(retry(job.queue, job.id), runningIn(engine, name).services)));
			});
		},
		start: (name: string, jobs: readonly Registration[], options?: StartOptions) => {
			tell(`${name} starts the jobs runtime`);
			return startRuntime(engine, name, jobs, options);
		},
		startup: (name: string) => Effect.sync(() => engine.startups.get(name) ?? "never started"),
		startupMessage: (name: string) => Effect.sync(() => engine.startupMessages.get(name) ?? "never failed"),
		stop: (name: string) => {
			tell(`${name} stops`);
			return Effect.suspend(() => runningIn(engine, name).stop).pipe(Effect.tap(() => Effect.sync(() => engine.runtimes.delete(name))));
		},
	};
}
