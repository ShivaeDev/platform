import { Config, Context, Data, Effect, type Layer, Redacted, Schema } from "effect";
import type * as Reactivity from "effect/reactivity/Reactivity";
import { expectTypeOf } from "vitest";
import type { EnqueueOptions } from "@shivaedev/jobs/server/enqueueOptions.ts";
import type { WorkerOptions } from "@shivaedev/jobs/server/WorkerOptions.ts";
import { githubSource } from "#server/github.ts";
import { type WebhookDelivery, webhookEvent } from "#server/registration.ts";
import { webhookRoute } from "#server/route.ts";
import type { WebhookPayloadError } from "#server/WebhookPayloadError.ts";
import { issueQueue } from "#test/fixture.ts";

class SenderCheckFailed extends Data.TaggedError("SenderCheckFailed") {}
class SenderPreferences extends Context.Service<
	SenderPreferences,
	{ readonly allows: (sender: string, at: number) => Effect.Effect<boolean, SenderCheckFailed> }
>()("@shivaedev/webhooks/test/SenderPreferences") {}
class OtherService extends Context.Service<OtherService, number>()("@shivaedev/webhooks/test/OtherService") {}
class OtherFailure extends Data.TaggedError("OtherFailure") {}

const Payload = Schema.Struct({ number: Schema.Number });
expectTypeOf(issueQueue.workerOptions).toEqualTypeOf<WorkerOptions>();
const pure = webhookEvent(Payload, (payload) => [issueQueue.enqueue(payload)]);
const metadata = webhookEvent(Payload, (payload, delivery) => {
	expectTypeOf(delivery).toEqualTypeOf<WebhookDelivery>();
	const options: EnqueueOptions = { id: delivery.id, startAfter: 1 };
	return [issueQueue.enqueue(payload, options)];
});
expectTypeOf<Effect.Services<ReturnType<typeof metadata.decode>>>().toEqualTypeOf<"queue webhook-issue">();
const checked = webhookEvent(Payload, (payload) =>
	Effect.gen(function* () {
		const preferences = yield* SenderPreferences;
		return (yield* preferences.allows("alice", 0)) ? [issueQueue.enqueue(payload)] : [];
	}),
);
const other = webhookEvent(Payload, () => Effect.flatMap(OtherService, () => Effect.fail(new OtherFailure())));
const source = githubSource({ events: { checked, other, pure }, key: Config.succeed(Redacted.make("compile-only")) });
const separateSources = webhookRoute({
	basePath: "/hooks",
	sources: {
		first: githubSource({ events: { checked }, key: Config.succeed(Redacted.make("compile-only")) }),
		second: githubSource({ events: { other }, key: Config.succeed(Redacted.make("compile-only")) }),
	},
});
expectTypeOf<Extract<Layer.Services<typeof separateSources>, SenderPreferences | OtherService>>().toEqualTypeOf<SenderPreferences | OtherService>();
const route = webhookRoute({ basePath: "/hooks", sources: { github: source } });

expectTypeOf<Effect.Error<ReturnType<typeof checked.decode>>>().toEqualTypeOf<WebhookPayloadError | SenderCheckFailed>();
expectTypeOf<Effect.Services<ReturnType<typeof checked.decode>>>().toEqualTypeOf<SenderPreferences | "queue webhook-issue">();
expectTypeOf<Effect.Error<ReturnType<typeof pure.decode>>>().toEqualTypeOf<WebhookPayloadError>();
expectTypeOf<Effect.Services<ReturnType<typeof pure.decode>>>().toEqualTypeOf<"queue webhook-issue">();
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
