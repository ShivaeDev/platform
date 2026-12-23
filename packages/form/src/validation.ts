import { Effect, type Schema, SchemaParser } from "effect";
import { messagesByField } from "#messages.ts";
import { type Encoded, type Fields, Invalid, type Snapshot } from "#shape.ts";

export function validation<TFields extends Fields>(schema: Schema.Struct<TFields>) {
	const decode = SchemaParser.decodeUnknownEffect(schema, { errors: "all" });
	return {
		decode,
		snapshot: (encoded: Encoded<TFields>) =>
			decode(encoded).pipe(
				Effect.map((decoded): Snapshot<TFields> => ({ decoded, encoded })),
				Effect.mapError((issue) => new Invalid({ messages: messagesByField(issue) })),
			),
	};
}
