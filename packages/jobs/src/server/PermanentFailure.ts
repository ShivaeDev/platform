import { Schema } from "effect";

export class PermanentFailure extends Schema.TaggedError<PermanentFailure>()("PermanentFailure", { reason: Schema.String }) {
	override get message() {
		return this.reason;
	}
}
