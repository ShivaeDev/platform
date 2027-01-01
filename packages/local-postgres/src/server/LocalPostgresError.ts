import { Schema } from "effect";

export class LocalPostgresError extends Schema.TaggedError<LocalPostgresError>()("LocalPostgresError", {
	message: Schema.String,
}) {
	// The message says what to change, and a stack would bury it. The server's setup makes a new one last, without the spans that led there.
	override readonly stack = `${this.name}: ${this.message}`;
}
