import { Effect, Schema } from "effect";
import type { CommandShape } from "#operation.ts";

export function commandPayload(command: CommandShape, payload: unknown) {
	const rejection = command.rejections.BadRequest;
	if (rejection === undefined) {
		return Effect.succeed(payload);
	}
	return command.payload.makeEffect(payload).pipe(
		Effect.mapError((issue) => new Schema.SchemaError(issue)),
		Effect.tap(Schema.encodeUnknownEffect(Schema.toCodecJson(command.payload))),
		Effect.catchTag("SchemaError", (error) =>
			Schema.decodeUnknownEffect(rejection)({ _tag: "BadRequest", message: error.message }).pipe(Effect.orDie, Effect.flatMap(Effect.fail)),
		),
	);
}
