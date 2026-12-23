import { Schema } from "effect";

function owner(name: string | undefined) {
	return name === undefined ? "a registration with no name" : `"${name}"`;
}

// A registration without a name is found by its first admin module, and one with neither is only described.
export class DuplicateModuleQueue extends Schema.TaggedError<DuplicateModuleQueue>()("DuplicateModuleQueue", {
	firstModule: Schema.optional(Schema.String),
	queue: Schema.String,
	secondModule: Schema.optional(Schema.String),
}) {
	override get message() {
		return `Queue "${this.queue}" is declared by both ${owner(this.firstModule)} and ${owner(this.secondModule)}.`;
	}
}
