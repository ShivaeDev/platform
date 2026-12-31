import { Context, type DateTime, Effect, Layer, type Option, Redacted, Schema, SchemaGetter } from "effect";
import { expectTypeOf } from "vitest";
import { defineSchedule } from "#server/defineSchedule.ts";
import { defineQueue, type JobRegistration } from "#server/definition.ts";
import type { PgBossError, PgBossPayloadError } from "#server/error.ts";
import type { PgBoss } from "#server/PgBoss.ts";
import { queueLayer } from "#server/queueLayer.ts";
import { pgBossLayer } from "#server/service.ts";
import { workerLayer } from "#server/workerLayer.ts";

const PullRequestJob = Schema.Union([
	Schema.TaggedStruct("Refresh", { pullRequestId: Schema.NumberFromString }),
	Schema.TaggedStruct("Reconcile", { pullRequestId: Schema.NumberFromString }),
]);
const Queue = defineQueue({
	key: ["pullRequestId"],
	name: "pull-request",
	queue: { policy: "singleton" },
	schema: PullRequestJob,
});
const Identified = defineQueue({ id: ["pullRequestId"], name: "identified", schema: PullRequestJob });
const Ordinary = defineQueue({ name: "ordinary", schema: Schema.Struct({}) });
defineQueue({ name: "subjects", schema: Schema.Struct({ id: Schema.NumberFromString }), subject: [{ field: "id", label: "Message" }] });
// @ts-expect-error Subject columns must name fields in the decoded payload schema.
defineQueue({ name: "subjects", schema: Schema.Struct({ id: Schema.NumberFromString }), subject: [{ field: "missing", label: "Missing" }] });
const program = Effect.gen(function* () {
	yield* Queue.retry("job-id");
	yield* Queue.enqueue({ _tag: "Refresh", pullRequestId: 42 }, { startAfter: 1 });
	yield* Queue.enqueue({ _tag: "Reconcile", pullRequestId: 42 });
	// @ts-expect-error Producers supply decoded payloads.
	yield* Queue.enqueue({ _tag: "Refresh", pullRequestId: "42" });
	// @ts-expect-error Only declared tagged job kinds are accepted.
	yield* Queue.enqueue({ _tag: "Unknown", pullRequestId: 42 });
	// @ts-expect-error The queue owns its deterministic id.
	yield* Identified.enqueue({ _tag: "Refresh", pullRequestId: 42 }, { id: "override" });
	yield* Ordinary.enqueue({}, { id: "chosen" });
});
expectTypeOf(program).toEqualTypeOf<
	Effect.Effect<void, PgBossError | PgBossPayloadError, "queue pull-request" | "queue identified" | "queue ordinary">
>();
expectTypeOf<Effect.Success<ReturnType<typeof Ordinary.enqueue>>>().toEqualTypeOf<Option.Option<string>>();
// @ts-expect-error A job reaches nobody unless the app provides its queue, which it does for every worker it lists.
Effect.runPromise(program);

// @ts-expect-error A singleton queue must declare its key.
defineQueue({ name: "missing-key", queue: { policy: "singleton" }, schema: PullRequestJob });
for (const policy of ["stately", "exclusive"] as const) {
	defineQueue({ key: ["pullRequestId"], name: "keyed", queue: { policy }, schema: PullRequestJob });
	defineQueue({ name: "queue-wide", queue: { policy }, schema: PullRequestJob });
}
// @ts-expect-error A standard queue has no key, since its policy limits nothing per key.
defineQueue({ key: ["pullRequestId"], name: "standard-key", queue: { policy: "standard" }, schema: PullRequestJob });
// @ts-expect-error A queue without a policy is standard and has no key.
defineQueue({ key: ["pullRequestId"], name: "default-key", schema: PullRequestJob });
// @ts-expect-error Queue policies reject typos.
defineQueue({ name: "typo", queue: { policy: "singelton" }, schema: PullRequestJob });
// @ts-expect-error Keys name payload parts instead of using callbacks.
defineQueue({ key: () => "entity", name: "callback-key", queue: { policy: "singleton" }, schema: PullRequestJob });
// @ts-expect-error A singleton part must exist in every payload variant.
defineQueue({ key: ["missing"], name: "unknown-key", queue: { policy: "singleton" }, schema: PullRequestJob });
// @ts-expect-error An id part must exist in the payload schema.
defineQueue({ id: ["missing"], name: "unknown-id", schema: PullRequestJob });

class Handler extends Context.Service<Handler, number>()("@shivaedev/jobs/test/RegistrationHandler") {}
class Decoder extends Context.Service<Decoder, number>()("@shivaedev/jobs/test/RegistrationDecoder") {}
class Scheduler extends Context.Service<Scheduler, number>()("@shivaedev/jobs/test/RegistrationScheduler") {}

const ServiceQueue = defineQueue({
	name: "registration",
	schema: Schema.Struct({
		value: Schema.String.pipe(
			Schema.decodeTo(Schema.String, {
				decode: SchemaGetter.checkEffect(() => Effect.as(Decoder, true)),
				encode: SchemaGetter.passthrough(),
			}),
		),
	}),
});
const OtherQueue = defineQueue({ name: "other", schema: Schema.Struct({ count: Schema.Number }) });
const Schedule = defineSchedule({ cron: "0 * * * *", name: "scheduled" });
const registrations = [
	ServiceQueue.handle(() => Handler),
	OtherQueue.handle(() => Effect.void),
	Schedule.run(Scheduler),
] satisfies readonly JobRegistration[];
const queues = queueLayer(registrations);
type Queues = "queue registration" | "queue other" | "schedule scheduled";
expectTypeOf<Layer.Success<typeof queues>>().toEqualTypeOf<Queues>();
expectTypeOf<Layer.Services<typeof queues>>().toEqualTypeOf<PgBoss>();
const workers = workerLayer(registrations);
expectTypeOf<Layer.Services<typeof workers>>().toEqualTypeOf<PgBoss | Queues | Handler | Decoder | Scheduler>();

const collection: readonly JobRegistration<Handler | Decoder | Scheduler>[] = registrations;
const collected = workerLayer(collection).pipe(Layer.provide(queueLayer(collection)));
expectTypeOf<Layer.Services<typeof collected>>().toEqualTypeOf<PgBoss | Handler | Decoder | Scheduler>();
const boot = Layer.build(collected.pipe(Layer.provide(pgBossLayer({ connectionString: Redacted.make("postgresql://compile-only") })))).pipe(
	Effect.scoped,
);
// @ts-expect-error Worker and decoder services must be provided before the app runs.
Effect.runPromise(boot);
Effect.runPromise(boot.pipe(Effect.provideService(Handler, 1), Effect.provideService(Decoder, 1), Effect.provideService(Scheduler, 1)));

const widened: readonly JobRegistration[] = registrations;
expectTypeOf<Layer.Services<ReturnType<typeof workerLayer<typeof widened>>>>().toEqualTypeOf<unknown>();

// @ts-expect-error A queue without a handler would keep its jobs forever.
queueLayer([OtherQueue]);
// @ts-expect-error A schedule needs an effect before it can be registered.
queueLayer([Schedule]);

const Instants = Schema.Struct({ account: Schema.String, turnedOnAt: Schema.DateTimeUtc, zonedAt: Schema.DateTimeZoned });
defineQueue({ id: ["account", "turnedOnAt", "zonedAt"], key: ["turnedOnAt"], name: "instants", queue: { policy: "exclusive" }, schema: Instants });
expectTypeOf<typeof Instants.Type.turnedOnAt>().toEqualTypeOf<DateTime.Utc>();
// @ts-expect-error A JavaScript Date is not an identity part; decode it to a DateTime.
defineQueue({ id: ["at"], name: "dates", schema: Schema.Struct({ at: Schema.Date }) });

// @ts-expect-error Nested values are not scalar identity parts.
defineQueue({ id: ["nested"], name: "nested", schema: Schema.Struct({ nested: Schema.Struct({ id: Schema.String }) }) });
// @ts-expect-error Optional fields are not scalar identity parts.
defineQueue({ id: ["optional"], name: "optional", schema: Schema.Struct({ optional: Schema.optional(Schema.String) }) });
