import { type Context, Effect, Layer, Option, type Redacted, type Schema } from "effect";
import { BadRequest } from "@shivaedev/errors/taxonomy.ts";
import { decodeJob } from "@shivaedev/jobs/server/decodeJobs.ts";
import type { PgBossError, PgBossPayloadError } from "@shivaedev/jobs/server/error.ts";
import type { JobPage } from "@shivaedev/jobs/server/health.ts";
import { PgBossInspection } from "@shivaedev/jobs/server/inspection/service.ts";
import type { PgBossService } from "@shivaedev/jobs/server/service.ts";
import { type JobsEntry, type JobsPayload, jobsQueue } from "#jobs/entry.ts";
import { JobsNotFailed } from "#jobs/NotFailed.ts";
import { JobsPayloadInvalid, JobsQueueUnregistered, JobsUnavailable } from "#jobs/schemas.ts";
import { RegisteredQueues } from "#server/RegisteredQueues.ts";

type Declared<E> = E extends Schema.SchemaError
	? BadRequest
	: E extends PgBossPayloadError
		? JobsPayloadInvalid
		: E extends PgBossError
			? JobsUnavailable
			: never;

function jobsFailures<A, E extends PgBossError | PgBossPayloadError | Schema.SchemaError, R>(
	effect: Effect.Effect<A, E, R>,
): Effect.Effect<A, Declared<E>, R>;
function jobsFailures<A, R>(
	effect: Effect.Effect<A, PgBossError | PgBossPayloadError | Schema.SchemaError, R>,
): Effect.Effect<A, BadRequest | JobsPayloadInvalid | JobsUnavailable, R> {
	return effect.pipe(
		Effect.mapError((error) => {
			switch (error._tag) {
				case "SchemaError":
					return new BadRequest({ message: "This page of jobs could not be read. Open the jobs page again." });
				case "PgBossPayloadError":
					return new JobsPayloadInvalid({ queue: error.queue });
				case "PgBossError":
					return new JobsUnavailable({ operation: error.operation });
			}
		}),
	);
}

interface StoredJob {
	readonly data: Redacted.Redacted<unknown>;
}

// A payload that no longer fits its queue is left out, because without its Schema nothing knows which of its fields are secret.
function shown<TPayload extends JobsPayload<JobsEntry>>(definition: { readonly name: string; readonly schema: TPayload }) {
	return <TJob extends StoredJob>({ data: stored, ...job }: TJob) =>
		decodeJob(definition)(Option.some({ data: stored })).pipe(
			Effect.map(Option.map(({ data }) => data)),
			Effect.orElseSucceed(() => Option.none<unknown>()),
			Effect.map((data) => ({ ...job, data })),
		);
}

function shownPage<TPayload extends JobsPayload<JobsEntry>>(definition: { readonly name: string; readonly schema: TPayload }) {
	return <TJob extends StoredJob>({ jobs, next }: JobPage<TJob>) =>
		Effect.map(Effect.forEach(jobs, shown(definition)), (page) => ({ jobs: page, next }));
}

// The Layer keeps the queue schemas' decoding services, so the page's operations require only RegisteredQueues.
export function pgBossQueues<const TQueues extends readonly JobsEntry[], TService>(
	service: Context.Service<TService, PgBossService>,
	...queues: TQueues
) {
	return Layer.effect(
		RegisteredQueues,
		Effect.gen(function* () {
			const runtime = yield* service;
			const inspection = yield* PgBossInspection;
			const decoding = yield* Effect.context<JobsPayload<TQueues[number]>["DecodingServices"]>();
			const entries: readonly TQueues[number][] = queues;
			function registered(name: string) {
				const entry = entries.find((candidate) => candidate.name === name);
				return entry === undefined ? Effect.fail(new JobsQueueUnregistered({ queue: name })) : Effect.succeed(jobsQueue(entry));
			}
			function read<A, E extends PgBossError | PgBossPayloadError | Schema.SchemaError>(
				queue: string,
				run: (definition: ReturnType<typeof jobsQueue<TQueues[number]>>) => Effect.Effect<A, E, JobsPayload<TQueues[number]>["DecodingServices"]>,
			) {
				return Effect.flatMap(registered(queue), (definition) => Effect.provideContext(jobsFailures(run(definition)), decoding));
			}
			return RegisteredQueues.of({
				activeJobs: (queue, options) => read(queue, (definition) => inspection.activeJobs(definition, options)),
				counts: (queue) => read(queue, inspection.counts),
				deadLetteredJobs: (queue, options) =>
					read(queue, (definition) => Effect.flatMap(inspection.deadLetteredJobs(definition, options), shownPage(definition))),
				failedJobs: (queue, options) =>
					read(queue, (definition) => Effect.flatMap(inspection.failedJobs(definition, options), shownPage(definition))),
				getJob: (queue, id) =>
					read(queue, (definition) =>
						Effect.flatMap(inspection.getJob(definition, id), (job) => Effect.transposeOption(Option.map(job, shown(definition)))),
					),
				health: () => jobsFailures(inspection.health(queues)),
				retry: (queue, id) =>
					Effect.gen(function* () {
						const definition = yield* registered(queue);
						const job = yield* jobsFailures(inspection.getJob(definition, id));
						if (Option.isNone(job) || job.value.state !== "failed") {
							return yield* new JobsNotFailed({ id, queue });
						}
						yield* jobsFailures(runtime.retry(definition, id));
					}),
				runScheduleNow: (name) => {
					const schedule = entries.find((candidate) => candidate.name === name && !("schema" in candidate));
					if (schedule === undefined || "schema" in schedule) {
						return Effect.fail(new JobsQueueUnregistered({ queue: name }));
					}
					return runtime.runScheduleNow({ name: schedule.name, scheduleOptions: schedule.scheduleOptions ?? {} }).pipe(
						Effect.catchTag("PgBossNotFoundError", () => Effect.fail(new JobsQueueUnregistered({ queue: name }))),
						Effect.catchTag("PgBossError", (error) => Effect.fail(new JobsUnavailable({ operation: error.operation }))),
					);
				},
			});
		}),
	).pipe(Layer.provide(PgBossInspection.layer));
}
