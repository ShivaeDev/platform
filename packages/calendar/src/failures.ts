import { Schema } from "effect";

export class CalendarNotConnected extends Schema.TaggedError<CalendarNotConnected>()("CalendarNotConnected", {}) {
	override get message() {
		return "This person has not connected a calendar";
	}
}

// The person took the access away at Google, or Google ended it. Only connecting again helps.
export class CalendarAccessLost extends Schema.TaggedError<CalendarAccessLost>()("CalendarAccessLost", {}) {
	override get message() {
		return "Google no longer gives access to this person's calendar";
	}
}

export class CalendarUnavailable extends Schema.TaggedError<CalendarUnavailable>()("CalendarUnavailable", { reason: Schema.String }) {
	get isTransient(): true {
		return true;
	}

	override get message() {
		return `Google Calendar is unavailable: ${this.reason}`;
	}
}
