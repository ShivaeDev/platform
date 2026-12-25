import { Effect, Schema, SchemaGetter } from "effect";
import { isSensitiveKey, redactText } from "@shivaedev/errors/sensitive.ts";

const redactMessage = SchemaGetter.transform((message: string) => redactText(message, isSensitiveKey));
const MaskedText = Schema.String.pipe(Schema.decodeTo(Schema.String, { decode: redactMessage, encode: redactMessage }));
export const JobFailure = Schema.Struct({
	_tag: Schema.String.pipe(Schema.withDecodingDefaultKey(Effect.succeed("Error"))),
	message: MaskedText,
	rootCause: Schema.optionalKey(MaskedText),
});
export type JobFailure = typeof JobFailure.Type;
