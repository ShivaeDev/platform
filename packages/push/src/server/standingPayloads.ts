import type { Placeholder } from "#server/payloads.ts";
import { STANDING_TYPE } from "#wire.ts";

// The placeholder stands in the attributes too, because the phone draws from them alone.
export function standingPayload(sealed: string, placeholder: Placeholder, channel: string, timestamp: number) {
	return {
		aps: {
			alert: { body: placeholder.body, sound: "default", title: placeholder.title },
			attributes: { b: placeholder.body, s: sealed, t: placeholder.title },
			"attributes-type": STANDING_TYPE,
			"content-state": {},
			event: "start",
			"input-push-channel": channel,
			timestamp,
		},
	};
}

// Apple gives no length for the id of a channel, so the room for it is generous.
export function longestStandingPayload(sealed: string, placeholder: Placeholder) {
	return standingPayload(sealed, placeholder, "A".repeat(128), 9_999_999_999);
}

export function standingEndPayload(timestamp: number) {
	const leavesLockScreenAtOnce = { "dismissal-date": timestamp - 1 };
	return { aps: { "content-state": {}, ...leavesLockScreenAtOnce, event: "end", timestamp } };
}
