import { Schema } from "effect";

export const DiscordErrorBody = Schema.Struct({
	code: Schema.Number,
	errors: Schema.optionalKey(Schema.Unknown),
	message: Schema.String,
});
export type DiscordErrorBody = typeof DiscordErrorBody.Type;
