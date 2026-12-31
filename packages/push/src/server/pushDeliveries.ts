import { Schema } from "effect";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import { makePgBoss } from "@shivaedev/jobs/server/service.ts";

// A delivery names the owner and the device key it was sealed for, so it reaches no one who registers the same phone after it was queued.
const PushDelivery = Schema.Struct({
	collapseId: Schema.String,
	expiresAt: Schema.optionalKey(Schema.DateTimeUtcFromMillis),
	keyFingerprint: Schema.String,
	owner: Schema.String,
	quiet: Schema.optionalKey(Schema.Boolean),
	sealed: Schema.String,
	standing: Schema.optionalKey(Schema.String),
	token: Schema.Redacted(Schema.String),
	updates: Schema.optionalKey(Schema.Literal(true)),
	withdraws: Schema.optionalKey(Schema.Literal(true)),
});

// Retries start after ten seconds and grow to a quarter of an hour, so a provider outage of about an hour still delivers.
export const deliveryRetries = { retryBackoff: true, retryDelay: 10, retryDelayMax: 900, retryLimit: 9 };

export const pushDeliveries = defineQueue({ name: "push.deliveries", queue: deliveryRetries, schema: PushDelivery });

export const PushJobs = makePgBoss("@shivaedev/push/PushJobs");
