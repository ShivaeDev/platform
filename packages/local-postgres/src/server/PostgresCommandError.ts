import { Schema } from "effect";

export class PostgresCommandError extends Schema.TaggedError<PostgresCommandError>()("PostgresCommandError", {
	cause: Schema.optional(Schema.Unknown),
	command: Schema.String,
	exitCode: Schema.optional(Schema.Number),
	message: Schema.String,
}) {
	// The command's own words say what is wrong, and a stack would bury them.
	override readonly stack = `${this.name}: ${this.message}`;
}
