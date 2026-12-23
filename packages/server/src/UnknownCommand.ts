import { Schema } from "effect";

export class UnknownCommand extends Schema.TaggedError<UnknownCommand>()("UnknownCommand", { message: Schema.String }) {
	// A person at a terminal reads the list, and a stack would bury or repeat it.
	override readonly stack = this.name;
}
