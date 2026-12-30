import { Effect, Redacted, Schema } from "effect";
import type { JobPayloadSchema } from "#server/definition.ts";
import { PgBossPayloadError } from "#server/error.ts";
import { payloadOf } from "#server/tracing.ts";

export function quotedSchema(schema: string): string {
	return `"${schema.replaceAll('"', '""')}"`;
}

export function unreadable(queue: string) {
	return (error: Schema.SchemaError) => new PgBossPayloadError({ direction: "decode", original: Redacted.make(error), queue });
}

export function decodeStoredData<const TName extends string, const TPayload extends JobPayloadSchema | typeof Schema.Null>(
	queue: { readonly name: TName; readonly schema: TPayload },
	data: unknown,
): Effect.Effect<TPayload["Type"], PgBossPayloadError, TPayload["DecodingServices"]> {
	return Schema.decodeUnknownEffect(Schema.toCodecJson(queue.schema))(payloadOf(data)).pipe(Effect.mapError(unreadable(queue.name)));
}
