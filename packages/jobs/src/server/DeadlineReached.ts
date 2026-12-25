import { Schema } from "effect";

export class DeadlineReached extends Schema.TaggedError<DeadlineReached>()("DeadlineReached", { seconds: Schema.Number }) {
	override get message() {
		return `Job attempt hit its ${this.seconds}s deadline`;
	}
}
