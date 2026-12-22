import { Config, Context, Data, Effect, type Layer, Redacted, Schema } from "effect";
import type * as Reactivity from "effect/reactivity/Reactivity";
import { expectTypeOf } from "vitest";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import type { EnqueueOptions } from "@shivaedev/jobs/server/enqueueOptions.ts";
import type { WorkerOptions } from "@shivaedev/jobs/server/WorkerOptions.ts";
import { githubSource } from "#server/github.ts";
import { enqueueWebhookJobs, type WebhookDelivery, webhookEvent, webhookJob } from "#server/registration.ts";
import { webhookRoute } from "#server/route.ts";
import type { WebhookEnqueue } from "#server/WebhookEnqueue.ts";
import type { WebhookPayloadError } from "#server/WebhookPayloadError.ts";
import { issueQueue, Jobs } from "#test/fixture.ts";

class SenderCheckFailed extends Data.TaggedError("SenderCheckFailed") {}
class SenderPreferences extends Context.Service<
	SenderPreferences,
	{ readonly allows: (sender: string, at: number) => Effect.Effect<boolean, SenderCheckFailed> }
>()("@shivaedev/webhooks/test/SenderPreferences") {}
class OtherService extends Context.Service<OtherService, number>()("@shivaedev/webhooks/test/OtherService") {}
class OtherFailure extends Data.TaggedError("OtherFailure") {}

const Payload = Schema.Struct({ number: Schema.Number });
expectTypeOf(issueQueue.workerOptions).toEqualTypeOf<WorkerOptions>();
const pure = webhookEvent(Payload, (payload) => [webhookJob(issueQueue, payload)]);
webhookJob<typeof issueQueue.name, typeof issueQueue.schema>(issueQueue, { number: 42 });
const metadata = webhookEvent(Payload, (payload, delivery) => {
	expectTypeOf(delivery).toEqualTypeOf<WebhookDelivery>();
	const options: EnqueueOptions = { id: delivery.id, retryLimit: 3, startAfter: 1 };
	return [webhookJob(issueQueue, payload, options)];
});
expectTypeOf<Effect.Services<ReturnType<typeof metadata.decode>>>().toEqualTypeOf<never>();
const keyed = defineQueue({ key: ["number"], name: "keyed", queue: { policy: "singleton" }, schema: Payload });
webhookJob(keyed, { number: 42 }, { id: "chosen-id", startAfter: 1 });
const identified = defineQueue({ id: ["number"], name: "identified", schema: Payload });
webhookJob(identified, { number: 42 }, { startAfter: 1 });
// @ts-expect-error The queue definition owns its deterministic id, as in jobs.enqueue.
webhookJob(identified, { number: 42 }, { id: "override" });
const conflicting: EnqueueOptions = { id: "override" };
// @ts-expect-error Non-literal options cannot override a definition-owned id.
webhookJob(identified, { number: 42 }, conflicting);
// @ts-expect-error The queue definition owns its singleton key, as in jobs.enqueue.
webhookJob(keyed, { number: 42 }, { singletonKey: "override" });
// @ts-expect-error Enqueue options must not weaken the queue's payload type.
webhookJob(issueQueue, { number: "42" }, { startAfter: 1 });
const enqueued = enqueueWebhookJobs([webhookJob(issueQueue, { number: 42 })]);
expectTypeOf<Effect.Services<typeof enqueued>>().toEqualTypeOf<WebhookEnqueue>();
const checked = webhookEvent(Payload, (payload) =>
	Effect.gen(function* () {
		const preferences = yield* SenderPreferences;
		return (yield* preferences.allows("alice", 0)) ? [webhookJob(issueQueue, payload)] : [];
	}),
);
const other = webhookEvent(Payload, () => Effect.flatMap(OtherService, () => Effect.fail(new OtherFailure())));
const source = githubSource({ events: { checked, other, pure }, key: Config.succeed(Redacted.make("compile-only")) });
const separateSources = webhookRoute({
	basePath: "/hooks",
	jobs: Jobs,
	sources: {
		first: githubSource({ events: { checked }, key: Config.succeed(Redacted.make("compile-only")) }),
		second: githubSource({ events: { other }, key: Config.succeed(Redacted.make("compile-only")) }),
	},
});
expectTypeOf<Extract<Layer.Services<typeof separateSources>, SenderPreferences | OtherService>>().toEqualTypeOf<SenderPreferences | OtherService>();
const route = webhookRoute({ basePath: "/hooks", jobs: Jobs, sources: { github: source } });

expectTypeOf<Effect.Error<ReturnType<typeof checked.decode>>>().toEqualTypeOf<WebhookPayloadError | SenderCheckFailed>();
expectTypeOf<Effect.Services<ReturnType<typeof checked.decode>>>().toEqualTypeOf<SenderPreferences>();
expectTypeOf<Effect.Error<ReturnType<typeof pure.decode>>>().toEqualTypeOf<WebhookPayloadError>();
expectTypeOf<Effect.Services<ReturnType<typeof pure.decode>>>().toEqualTypeOf<never>();
expectTypeOf<Extract<Layer.Services<typeof route>, SenderPreferences | OtherService>>().toEqualTypeOf<SenderPreferences | OtherService>();
expectTypeOf<Extract<Layer.Services<typeof route>, Reactivity.Reactivity>>().toEqualTypeOf<Reactivity.Reactivity>();

// @ts-expect-error Providing all other services still leaves the mapping's service required.
const missingCheck: Layer.Layer<
	Layer.Success<typeof route>,
	Layer.Error<typeof route>,
	Exclude<Layer.Services<typeof route>, SenderPreferences>
> = route;
void missingCheck;

const refused = webhookEvent(Payload, () => Effect.fail(new SenderCheckFailed()));
expectTypeOf<Effect.Error<ReturnType<typeof refused.decode>>>().toEqualTypeOf<WebhookPayloadError | SenderCheckFailed>();
