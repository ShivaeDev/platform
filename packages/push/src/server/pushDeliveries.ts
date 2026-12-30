import { Schema } from "effect";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import { makePgBoss } from "@shivaedev/jobs/server/service.ts";

// A delivery names the owner and the device key it was sealed for, so it reaches no one who registers the same phone after it was queued.
const PushDelivery = Schema.Struct({
	collapseId: Schema.String,
	expiresAt: Schema.optionalKey(Schema.DateTimeUtcFromMillis),
	keyFingerprint: Schema.String,
	owner: Schema.String,
	sealed: Schema.String,
	token: Schema.Redacted(Schema.String),
	withdraws: Schema.optionalKey(Schema.Literal(true)),
});

// Retries start after ten seconds and grow to a quarter of an hour, so a provider outage of about an hour still delivers.
export const pushDeliveries = defineQueue({
	name: "push.deliveries",
	queue: { retryBackoff: true, retryDelay: 10, retryDelayMax: 900, retryLimit: 9 },
	schema: PushDelivery,
});

export const PushJobs = makePgBoss("@shivaedev/push/PushJobs");
