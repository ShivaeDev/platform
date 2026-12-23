import { type Config, Context, type Duration, Effect, Layer, type Option, Redacted, Schema, SchemaGetter } from "effect";
import { expectTypeOf } from "vitest";
import { decodeJob } from "#server/decodeJobs.ts";
import { defineSchedule } from "#server/defineSchedule.ts";
import { defineQueue, type JobContext } from "#server/definition.ts";
import type { PgBossError, PgBossQueueNamesError, PgBossQueueOptionsError } from "#server/error.ts";
import { PgBossInspection } from "#server/inspection/service.ts";
import type { PgBoss } from "#server/PgBoss.ts";
import { makePgBoss, pgBossLayer } from "#server/service.ts";

class HandlerDependency extends Context.Service<HandlerDependency, number>()("@shivaedev/jobs/test/HandlerDependency") {}

expectTypeOf<JobContext["remainingBudget"]>().toEqualTypeOf<Effect.Effect<Duration.Duration>>();

const Queue = defineQueue({
	name: "typed",
	schema: Schema.Struct({
		count: Schema.NumberFromString,
		label: Schema.String,
	}),
});
// @ts-expect-error pg-boss durable payloads must encode and decode as objects.
defineQueue({ name: "primitive", schema: Schema.String });
const Jobs = makePgBoss("@test/TypedJobs");
// @ts-expect-error Connection secrets stay redacted until the pg-boss adapter.
pgBossLayer({ connectionString: "postgresql://compile-only" });
const layer = Jobs.layer({ jobs: [Queue.handle((payload) => Effect.map(HandlerDependency, (value) => value + payload.count))] }).pipe(
	Layer.provide(pgBossLayer({ connectionString: Redacted.make("postgresql://compile-only") })),
);

expectTypeOf<Layer.Error<typeof layer>>().toEqualTypeOf<Config.ConfigError | PgBossError | PgBossQueueNamesError | PgBossQueueOptionsError>();

const boot = Effect.asVoid(Jobs).pipe(Effect.provide(layer));
// @ts-expect-error The handler's service requirement remains visible on the Layer.
Effect.runPromise(boot);
Effect.runPromise(boot.pipe(Effect.provideService(HandlerDependency, 1)));

const program = Effect.gen(function* () {
	const jobs = yield* Jobs;
	yield* jobs.enqueue(Queue, { count: 1, label: "one" });
	yield* jobs.retry(Queue, "job-id");

	// @ts-expect-error Missing payload fields remain rejected.
	yield* jobs.enqueue(Queue, { count: 1 });
});
void program;

const EmailJobs = makePgBoss("@test/EmailJobs");

defineQueue({
	key: [],
	name: "options",
	queue: { policy: "singleton", retryDelayMax: 30 },
	schema: Schema.Struct({}),
});
// @ts-expect-error The definition owns its name.
defineQueue({ name: "owned-name", queue: { name: "other" }, schema: Schema.Struct({}) });
// @ts-expect-error The adapter owns dead-letter setup.
defineQueue({ name: "owned-dlq", queue: { deadLetter: "other" }, schema: Schema.Struct({}) });

const RequiresDecode = defineQueue({
	name: "requires-decode",
	schema: Schema.Struct({
		value: Schema.String.pipe(
			Schema.decodeTo(Schema.String, {
				decode: SchemaGetter.checkEffect(() => Effect.as(HandlerDependency, true)),
				encode: SchemaGetter.passthrough(),
			}),
		),
	}),
});
const followUpLayer = Jobs.layer({
	jobs: [
		Queue.handle((payload) =>
			Effect.gen(function* () {
				yield* HandlerDependency;
				const jobs = yield* Jobs;
				yield* jobs.enqueue(Queue, payload);
			}),
		),
		defineSchedule({ cron: "0 * * * *", name: "follow-up" }).run(
			Effect.flatMap(Jobs, (jobs) => jobs.enqueue(Queue, { count: 1, label: "scheduled" })),
		),
	],
}).pipe(Layer.provide(pgBossLayer({ connectionString: Redacted.make("postgresql://compile-only") })));
expectTypeOf<Layer.Services<typeof followUpLayer>>().toEqualTypeOf<HandlerDependency>();

const crossJobsLayer = Jobs.layer({
	jobs: [Queue.handle(() => Effect.asVoid(EmailJobs))],
});
expectTypeOf<Layer.Services<typeof crossJobsLayer>>().toEqualTypeOf<"@test/EmailJobs" | import("#server/PgBoss.ts").PgBoss>();

defineQueue({ name: "batch", schema: Schema.Struct({}), worker: { batchSize: 5, localConcurrency: 3 } });
// @ts-expect-error pg-boss concurrency remains numeric.
defineQueue({ name: "invalid-concurrency", schema: Schema.Struct({}), worker: { localConcurrency: "3" } });

expectTypeOf<Layer.Services<typeof PgBossInspection.layer>>().toEqualTypeOf<PgBoss>();
const listing = Effect.flatMap(PgBossInspection, (inspection) => inspection.failedJobs(RequiresDecode, { limit: 10 }));
expectTypeOf<Effect.Services<typeof listing>>().toEqualTypeOf<"@shivaedev/jobs/PgBossInspection">();
expectTypeOf<Effect.Success<typeof listing>["jobs"][number]["data"]>().toEqualTypeOf<Redacted.Redacted<unknown>>();
const lookup = Effect.flatMap(PgBossInspection, (inspection) => inspection.getJob(RequiresDecode, "id"));
const decoded = Effect.flatMap(lookup, (job) => decodeJob(RequiresDecode)(job));
expectTypeOf<Effect.Services<typeof decoded>>().toEqualTypeOf<"@shivaedev/jobs/PgBossInspection" | HandlerDependency>();
expectTypeOf<Option.Option.Value<Effect.Success<typeof decoded>>["data"]>().toEqualTypeOf<Option.Option<unknown>>();
