import { Schema } from "effect";

export class PushTooLarge extends Schema.TaggedError<PushTooLarge>()("PushTooLarge", { bytes: Schema.Number, limit: Schema.Number }) {
	override get message() {
		return `The push payload would be ${this.bytes} bytes, over the providers' limit of ${this.limit}`;
	}
}
