import { Schema } from "effect";

export class CollapseIdTooLong extends Schema.TaggedError<CollapseIdTooLong>()("CollapseIdTooLong", { bytes: Schema.Number, limit: Schema.Number }) {
	override get message() {
		return `The collapse id is ${this.bytes} bytes, over APNs' limit of ${this.limit}`;
	}
}
