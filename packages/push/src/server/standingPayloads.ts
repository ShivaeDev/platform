import type { Placeholder } from "#server/payloads.ts";
import { STANDING_TYPE } from "#wire.ts";

interface Start {
	readonly channel: string;
	readonly placeholder: Placeholder;
	readonly quiet: boolean;
	readonly sealed: string;
	readonly timestamp: number;
}

// The placeholder stands in the attributes too, because the phone draws from them alone.
export function standingPayload({ channel, placeholder, quiet, sealed, timestamp }: Start) {
	return {
		aps: {
			alert: { body: placeholder.body, title: placeholder.title, ...(quiet ? {} : { sound: "default" }) },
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
	return standingPayload({ channel: "A".repeat(128), placeholder, quiet: false, sealed, timestamp: 9_999_999_999 });
}

export function standingChangePayload(sealed: string, timestamp: number) {
	return { aps: { "content-state": { s: sealed }, event: "update", timestamp } };
}

export function standingEndPayload(timestamp: number) {
	const leavesLockScreenAtOnce = { "dismissal-date": timestamp - 1 };
	return { aps: { "content-state": {}, ...leavesLockScreenAtOnce, event: "end", timestamp } };
}
