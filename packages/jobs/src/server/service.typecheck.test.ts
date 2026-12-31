import { type Config, Context, Effect, Layer, type Option, Redacted, Schema, SchemaGetter } from "effect";
import { expectTypeOf } from "vitest";
import { decodeJob } from "#server/decodeJobs.ts";
import { defineSchedule } from "#server/defineSchedule.ts";
import { defineQueue } from "#server/definition.ts";
import type { PgBossError } from "#server/error.ts";
import { PgBossInspection } from "#server/inspection/service.ts";
import type { PgBoss } from "#server/PgBoss.ts";
import { queueLayer } from "#server/queueLayer.ts";
import { pgBossLayer } from "#server/service.ts";
import { workerLayer } from "#server/workerLayer.ts";

class HandlerDependency extends Context.Service<HandlerDependency, number>()("@shivaedev/jobs/test/HandlerDependency") {}

const Queue = defineQueue({
	name: "typed",
	schema: Schema.Struct({
		count: Schema.NumberFromString,
		label: Schema.String,
	}),
});
// @ts-expect-error pg-boss durable payloads must encode and decode as objects.
defineQueue({ name: "primitive", schema: Schema.String });
// @ts-expect-error Connection secrets stay redacted until the pg-boss adapter.
pgBossLayer({ connectionString: "postgresql://compile-only" });
const client = pgBossLayer({ connectionString: Redacted.make("postgresql://compile-only") });
expectTypeOf<Layer.Error<typeof client>>().toEqualTypeOf<Config.ConfigError | PgBossError>();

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
const FollowUp = defineSchedule({ cron: "0 * * * *", name: "follow-up" });
const followUps = [
	Queue.handle((payload) => Effect.andThen(HandlerDependency, Queue.enqueue(payload))),
	FollowUp.run(Queue.enqueue({ count: 1, label: "scheduled" })),
];
const followUpLayer = workerLayer(followUps).pipe(Layer.provide(queueLayer(followUps)), Layer.provide(client));
expectTypeOf<Layer.Services<typeof followUpLayer>>().toEqualTypeOf<HandlerDependency>();
expectTypeOf<Effect.Services<typeof FollowUp.runNow>>().toEqualTypeOf<"schedule follow-up">();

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
