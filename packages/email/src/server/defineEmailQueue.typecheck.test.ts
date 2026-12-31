import { Effect, Layer, Redacted, Schema } from "effect";
import { queueLayer } from "@shivaedev/jobs/server/queueLayer.ts";
import { pgBossLayer } from "@shivaedev/jobs/server/service.ts";
import { defineEmailQueue } from "#server/defineEmailQueue.ts";

const Message = Schema.Union([
	Schema.Struct({ _tag: Schema.Literal("Confirm"), url: Schema.Redacted(Schema.String) }),
	Schema.Struct({ _tag: Schema.Literal("Reset"), url: Schema.Redacted(Schema.String) }),
]);
function render(message: typeof Message.Type) {
	return Effect.succeed({
		action: { label: message._tag, path: Redacted.value(message.url) },
		lines: ["Confirm"],
		subject: message._tag,
		to: "alice@example.test",
	});
}
const Confirmations = defineEmailQueue(Message, render, { name: "confirmations" });
const Named = defineEmailQueue(Message, render, { name: "auth-emails" });
const client = pgBossLayer({ connectionString: Redacted.make("postgresql://compile-only") });
const namedProducer = queueLayer(Named.registration.jobs).pipe(Layer.provide(client));
const confirmation = Confirmations.enqueue({ _tag: "Confirm", url: Redacted.make("https://app.test/confirm") });

// @ts-expect-error A process that registers only another queue cannot store this queue's jobs.
Effect.runPromise(confirmation.pipe(Effect.provide(namedProducer)));
Effect.runPromise(confirmation.pipe(Effect.provide(queueLayer(Confirmations.registration.jobs).pipe(Layer.provide(client)))));
// @ts-expect-error A one-time link must stay redacted until rendering.
Confirmations.enqueue({ _tag: "Reset", url: "https://app.test/reset" });
