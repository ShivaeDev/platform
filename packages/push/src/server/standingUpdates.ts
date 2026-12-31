import { Schema } from "effect";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import { deliveryRetries } from "#server/pushDeliveries.ts";

// The text is in the table, so a job that comes late or twice shows the newest one.
export const standingUpdates = defineQueue({
	name: "push.standing-updates",
	queue: deliveryRetries,
	schema: Schema.Struct({ id: Schema.String }),
});
