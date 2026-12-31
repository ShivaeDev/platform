import { Schema } from "effect";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import { deliveryRetries } from "#server/pushDeliveries.ts";

// The job that forgets comes when the time of what stands is over, and closes its channel too.
const StandingEnd = Schema.Struct({ forgets: Schema.optionalKey(Schema.Literal(true)), id: Schema.String });

export const standingEnds = defineQueue({ name: "push.standing-ends", queue: deliveryRetries, schema: StandingEnd });
