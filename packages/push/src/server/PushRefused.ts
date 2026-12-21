import { Schema } from "effect";

// The provider refused the server's credentials or settings. An operator can put them right, so the delivery keeps its retries.
export class PushRefused extends Schema.TaggedError<PushRefused>()("PushRefused", {
	provider: Schema.Literals(["APNs", "FCM"]),
	reason: Schema.String,
}) {
	override get message() {
		return `${this.provider} refused the server's credentials or settings: ${this.reason}`;
	}
}
