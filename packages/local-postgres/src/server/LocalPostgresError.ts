import { Schema } from "effect";

export class LocalPostgresError extends Schema.TaggedError<LocalPostgresError>()("LocalPostgresError", {
	message: Schema.String,
}) {
	// The message says what to change, and a stack would bury it.
	override readonly stack = `${this.name}: ${this.message}`;
}
