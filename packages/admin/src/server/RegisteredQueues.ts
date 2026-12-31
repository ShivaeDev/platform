import { Context, Effect, Layer, Option, type Schema } from "effect";
import type { BadRequest } from "@shivaedev/errors/taxonomy.ts";
import { retry } from "@shivaedev/jobs/server/adapters/retry.ts";
import { runScheduleNow } from "@shivaedev/jobs/server/adapters/runScheduleNow.ts";
import { decodeJob, decodeJobs } from "@shivaedev/jobs/server/decodeJobs.ts";
import type { PgBossError, PgBossPayloadError } from "@shivaedev/jobs/server/error.ts";
import type { ActiveJob, DeadLetteredJob, JobPage, JobPageOptions, JobsHealth, ListedJob } from "@shivaedev/jobs/server/health.ts";
import { PgBossInspection } from "@shivaedev/jobs/server/inspection/service.ts";
import type { Job } from "@shivaedev/jobs/server/job.ts";
import { PgBoss } from "@shivaedev/jobs/server/PgBoss.ts";
import { jobsQueue, type RegisteredQueue, registeredQueue } from "#jobs/entry.ts";
import { JobsNotFailed } from "#jobs/NotFailed.ts";
import { type JobsPayloadInvalid, JobsQueueUnregistered, JobsUnavailable } from "#jobs/schemas.ts";
import { AppQueues } from "#server/AppQueues.ts";
import { jobsFailures } from "#server/jobsFailures.ts";

type Read = JobsUnavailable | JobsQueueUnregistered;
type Listing = Read | JobsPayloadInvalid | BadRequest;

export class RegisteredQueues extends Context.Service<
	RegisteredQueues,
	{
		readonly activeJobs: (queue: string, options: JobPageOptions) => Effect.Effect<JobPage<ActiveJob>, Listing>;
		readonly deadLetteredJobs: (queue: string, options: JobPageOptions) => Effect.Effect<JobPage<DeadLetteredJob<Option.Option<unknown>>>, Listing>;
		readonly failedJobs: (queue: string, options: JobPageOptions) => Effect.Effect<JobPage<ListedJob<Option.Option<unknown>>>, Listing>;
		readonly getJob: (queue: string, id: string) => Effect.Effect<Option.Option<Job<Option.Option<unknown>>>, Read | JobsPayloadInvalid>;
		readonly health: () => Effect.Effect<JobsHealth, JobsUnavailable>;
		readonly queues: () => Effect.Effect<readonly RegisteredQueue[]>;
		readonly retry: (queue: string, id: string) => Effect.Effect<void, Read | JobsPayloadInvalid | JobsNotFailed>;
		readonly runScheduleNow: (schedule: string) => Effect.Effect<Option.Option<string>, Read>;
	}
>()("@shivaedev/admin/RegisteredQueues") {
	// What the Jobs page reads and does, over every queue of the app. It takes no job itself.
	static readonly layer = Layer.effect(
		RegisteredQueues,
		Effect.gen(function* () {
			const queues = yield* AppQueues;
			const onClient = Effect.provideService(PgBoss, yield* PgBoss);
			const inspection = yield* PgBossInspection;
			function registered(name: string) {
				const entry = queues.find((candidate) => candidate.name === name);
				return entry === undefined ? Effect.fail(new JobsQueueUnregistered({ queue: name })) : Effect.succeed(jobsQueue(entry));
			}
			function read<A, E extends PgBossError | PgBossPayloadError | Schema.SchemaError>(
				queue: string,
				run: (definition: ReturnType<typeof jobsQueue>) => Effect.Effect<A, E>,
			) {
				return Effect.flatMap(registered(queue), (definition) => jobsFailures(run(definition)));
			}
			return RegisteredQueues.of({
				activeJobs: (queue, options) => read(queue, (definition) => inspection.activeJobs(definition, options)),
				deadLetteredJobs: (queue, options) =>
					read(queue, (definition) => Effect.flatMap(inspection.deadLetteredJobs(definition, options), decodeJobs(definition))),
				failedJobs: (queue, options) =>
					read(queue, (definition) => Effect.flatMap(inspection.failedJobs(definition, options), decodeJobs(definition))),
				getJob: (queue, id) => read(queue, (definition) => Effect.flatMap(inspection.getJob(definition, id), decodeJob(definition))),
				health: () => jobsFailures(inspection.health(queues)),
				queues: () => Effect.succeed(queues.map(registeredQueue)),
				retry: (queue, id) =>
					Effect.gen(function* () {
						const definition = yield* registered(queue);
						const job = yield* jobsFailures(inspection.getJob(definition, id));
						if (Option.isNone(job) || job.value.state !== "failed") {
							return yield* new JobsNotFailed({ id, queue });
						}
						yield* jobsFailures(onClient(retry(definition, id)));
					}),
				runScheduleNow: (name) => {
					const schedule = queues.find((candidate) => candidate.name === name && !("schema" in candidate));
					if (schedule === undefined || "schema" in schedule) {
						return Effect.fail(new JobsQueueUnregistered({ queue: name }));
					}
					return onClient(runScheduleNow(schedule)).pipe(
						Effect.catchTag("PgBossNotFoundError", () => Effect.fail(new JobsQueueUnregistered({ queue: name }))),
						Effect.catchTag("PgBossError", (error) => Effect.fail(new JobsUnavailable({ operation: error.operation }))),
					);
				},
			});
		}),
	).pipe(Layer.provide(PgBossInspection.layer));
}
