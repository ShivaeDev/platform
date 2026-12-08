import { Effect, Layer, Redacted, Schema } from "effect";
import { expectTypeOf } from "vitest";
import type { QueueOptions } from "@shivaedev/jobs/server/queueOptions.ts";
import { pgBossLayer } from "@shivaedev/jobs/server/service.ts";
import type { WorkerOptions } from "@shivaedev/jobs/server/workerOptions.ts";
import { defineEmailQueue } from "#server/defineEmailQueue.ts";

const Message = Schema.Union([
	Schema.Struct({ _tag: Schema.Literal("Confirm"), url: Schema.Redacted(Schema.String) }),
	Schema.Struct({ _tag: Schema.Literal("Reset"), url: Schema.Redacted(Schema.String) }),
]);
function render(message: typeof Message.Type) {
	return Effect.succeed({
		from: "app@example.test",
		html: "Confirm",
		subject: message._tag,
		text: Redacted.value(message.url),
		to: "alice@example.test",
	});
}
const Confirmations = defineEmailQueue(Message, render, { name: "confirmations" });
expectTypeOf(Confirmations.queue.workerOptions).toEqualTypeOf<WorkerOptions>();
expectTypeOf(Confirmations.queue.queueOptions).toEqualTypeOf<Omit<QueueOptions, "maxDeferrals">>();
const Named = defineEmailQueue(Message, render, { name: "auth-emails" });
const client = pgBossLayer({ connectionString: Redacted.make("postgresql://compile-only") });
const namedProducer = Named.producerLayer.pipe(Layer.provide(client));
const confirmation = Confirmations.enqueue({ _tag: "Confirm", url: Redacted.make("https://app.test/confirm") });

// @ts-expect-error Another queue's producer does not provide this queue's service.
Effect.runPromise(confirmation.pipe(Effect.provide(namedProducer)));
Effect.runPromise(confirmation.pipe(Effect.provide(Confirmations.producerLayer.pipe(Layer.provide(client)))));
// @ts-expect-error The message union rejects unknown variants.
Confirmations.enqueue({ _tag: "Other", url: Redacted.make("https://app.test/confirm") });
// @ts-expect-error A one-time link must stay redacted until rendering.
Confirmations.enqueue({ _tag: "Reset", url: "https://app.test/reset" });
// @ts-expect-error Every email queue names itself.
defineEmailQueue(Message, render);
