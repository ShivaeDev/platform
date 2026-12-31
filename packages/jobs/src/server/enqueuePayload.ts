import { Effect, Redacted, Schema } from "effect";
import { enqueue } from "#server/adapters/enqueue.ts";
import type { JobPayloadSchema, JobQueue } from "#server/definition.ts";
import type { EnqueueOptions } from "#server/enqueueOptions.ts";
import { PgBossPayloadError } from "#server/error.ts";
import { payloadJobId, payloadKey } from "#server/payloadIdentity.ts";
import { capturePayload } from "#server/tracing.ts";

const identityOptions = Effect.fnUntraced(function* (queue: JobQueue, payload: object, options?: EnqueueOptions) {
	const { idParts, keyParts, name } = queue;
	if (idParts === undefined && keyParts === undefined) {
		return options;
	}
	return {
		...options,
		...(idParts === undefined ? {} : { id: yield* payloadJobId(name, idParts, payload) }),
		...(keyParts === undefined ? {} : { singletonKey: payloadKey(keyParts, payload) }),
	};
});

export const enqueuePayload = Effect.fnUntraced(function* <const TPayload extends JobPayloadSchema>(
	queue: JobQueue<TPayload>,
	payload: NoInfer<TPayload["Type"]>,
	options?: EnqueueOptions,
) {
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
