import { Schema } from "effect";

// The provider could not take the notification now and may take the same request later, so the delivery job retries it.
export class PushUnavailable extends Schema.TaggedError<PushUnavailable>()("PushUnavailable", {
	provider: Schema.Literals(["APNs", "FCM"]),
	reason: Schema.String,
}) {
	get isTransient(): true {
		return true;
	}

	override get message() {
		return `${this.provider} is unavailable: ${this.reason}`;
	}
}
