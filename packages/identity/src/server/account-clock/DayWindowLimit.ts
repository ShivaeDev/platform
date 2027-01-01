import { Schema } from "effect";

export class DayWindowLimit extends Schema.TaggedError<DayWindowLimit>()("DayWindowLimit", {
	from: Schema.String,
	limit: Schema.Number,
	to: Schema.String,
}) {
	override get message() {
		return `A window of days runs forward from its first day and spans at most ${this.limit} days; ${this.from} to ${this.to} does not`;
	}
}
