import { Clock, Config, Effect, Schema } from "effect";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import { makePgBoss } from "@shivaedev/jobs/server/service.ts";
import { githubSource } from "#server/github.ts";
import { webhookEvent, webhookJob } from "#server/registration.ts";
import { WebhookIgnored } from "#server/WebhookIgnored.ts";
import { deliveryEvent } from "#test/deliveryMetadata.ts";
import { mappingFailures } from "#test/mappingFailures.ts";
import { SenderPreferences } from "#test/senderCheck.ts";

export const WEBHOOK_SECRET = "webhook-story-signing-secret";
export const PRIVATE_FIELD = "private-body-field";
export const MAX_BODY_BYTES = 256;
export const RETENTION_AGE = "30 days";
export const RETENTION_BATCH_SIZE = 2;
export const Jobs = makePgBoss("@test/WebhooksJobs");
export const issueQueue = defineQueue({ name: "webhook-issue", queue: { notify: true }, schema: Schema.Struct({ number: Schema.Number }) });
export const auditQueue = defineQueue({ name: "webhook-audit", queue: { notify: true }, schema: Schema.Struct({ number: Schema.Number }) });
export const sources = {
	github: githubSource({
		events: {
			...mappingFailures,
			"delivery_issues": deliveryEvent,
			issues: webhookEvent(Schema.Struct({ action: Schema.String, issue: Schema.Struct({ number: Schema.Number }) }), ({ issue }) => [
				webhookJob(issueQueue, { number: issue.number }),
				webhookJob(auditQueue, { number: issue.number }),
			]),
			"opted_in_issues": webhookEvent(
				Schema.Struct({ issue: Schema.Struct({ number: Schema.Number }), sender: Schema.String }),
				({ sender, issue }) =>
					Effect.gen(function* () {
						const preferences = yield* SenderPreferences;
						const now = yield* Clock.currentTimeMillis;
						return (yield* preferences.allows(sender, now)) ? [webhookJob(issueQueue, { number: issue.number })] : [];
					}),
			),
			"paused_issues": webhookEvent(Schema.Struct({ issue: Schema.Struct({ number: Schema.Number }) }), () =>
				Effect.succeed(new WebhookIgnored({ reason: "the app is off for this repository" })),
			),
			ping: webhookEvent(Schema.Struct({ zen: Schema.String }), () => []),
		},
		key: Config.Redacted("WEBHOOK_SECRET"),
	}),
};
