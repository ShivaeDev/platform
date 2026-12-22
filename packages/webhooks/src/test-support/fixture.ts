import { Config, Effect, Schema } from "effect";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import { makePgBoss } from "@shivaedev/jobs/server/service.ts";
import { githubSource } from "#server/github.ts";
import { webhookEvent, webhookJob } from "#server/registration.ts";
import { WebhookIgnored } from "#server/WebhookIgnored.ts";
import { mappingFailures } from "#test/mappingFailures.ts";

export const WEBHOOK_SECRET = "webhook-story-signing-secret";
export const PRIVATE_FIELD = "private-body-field";
export const MAX_BODY_BYTES = 256;
export const Jobs = makePgBoss("@test/WebhooksJobs");

export const Payload = Schema.Struct({ issue: Schema.Struct({ number: Schema.Number }) });

export const issueQueue = defineQueue({ name: "webhook-issue", schema: Schema.Struct({ number: Schema.Number }) });
export const auditQueue = defineQueue({
	name: "webhook-audit",
	schema: Schema.Struct({
		delivery: Schema.Struct({ event: Schema.String, id: Schema.String, source: Schema.String }),
		number: Schema.Number,
	}),
});

export const github = githubSource({
	events: {
		...mappingFailures,
		issues: webhookEvent(Payload, ({ issue }, delivery) => [
			webhookJob(issueQueue, { number: issue.number }),
			webhookJob(auditQueue, { delivery, number: issue.number }, { id: delivery.id }),
		]),
		paused: webhookEvent(Payload, () => Effect.succeed(new WebhookIgnored({ reason: "the app is off for this repository" }))),
		ping: webhookEvent(Schema.Struct({ zen: Schema.String }), () => []),
	},
	key: Config.Redacted("WEBHOOK_SECRET"),
});
