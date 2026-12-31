import { Effect, Redacted, Schema } from "effect";
import { enqueue } from "#server/adapters/enqueue.ts";
import type { JobPayloadSchema, QueueDefinition } from "#server/definition.ts";
import type { EnqueueOptions, QueueEnqueueOptions } from "#server/enqueueOptions.ts";
import { PgBossPayloadError } from "#server/error.ts";
import { payloadJobId, payloadKey } from "#server/payloadIdentity.ts";
import { capturePayload } from "#server/tracing.ts";

const identityOptions = Effect.fnUntraced(function* (queue: Pick<QueueDefinition, "id" | "key" | "name">, payload: object, options?: EnqueueOptions) {
	if (queue.id === undefined && queue.key === undefined) {
		return options;
	}
	return {
		...options,
		...(queue.id === undefined ? {} : { id: yield* payloadJobId(queue.name, queue.id, payload) }),
		...(queue.key === undefined ? {} : { singletonKey: payloadKey(queue.key, payload) }),
	};
});

export const enqueuePayload = Effect.fnUntraced(function* <
	const TName extends string,
	const TPayload extends JobPayloadSchema,
	const TQueue extends QueueDefinition<TName, TPayload>,
>(queue: QueueDefinition<TName, TPayload> & TQueue, payload: NoInfer<Schema.Schema.Type<TPayload>>, options?: NoInfer<QueueEnqueueOptions<TQueue>>) {
	const encoded = yield* Schema.encodeUnknownEffect(Schema.toCodecJson(queue.schema))(payload).pipe(
		Effect.mapError((error) => new PgBossPayloadError({ direction: "encode", original: Redacted.make(error), queue: queue.name })),
	);
	if (typeof encoded !== "object" || encoded === null) {
		return yield* new PgBossPayloadError({
			direction: "encode",
			original: Redacted.make(new TypeError("pg-boss payloads must encode to objects")),
			queue: queue.name,
		});
	}
	const data = yield* capturePayload(encoded);
	const sendOptions = yield* identityOptions(queue, payload, options);
	const { policy } = queue.queueOptions;
	return yield* enqueue(queue.name, data, { ...sendOptions, refusesWhileWaiting: policy === "stately" || policy === "exclusive" });
});
