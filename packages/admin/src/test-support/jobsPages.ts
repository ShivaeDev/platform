import { Schema } from "effect";
import { defineSchedule } from "@shivaedev/jobs/server/defineSchedule.ts";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import { ScheduledWorker } from "#test/ScheduledWorker.ts";

export const Mail = defineQueue({
	name: "mail",
	queue: { retryLimit: 0 },
	schema: Schema.Struct({
		href: Schema.optionalKey(Schema.Redacted(Schema.String)),
		id: Schema.NumberFromString,
		token: Schema.optionalKey(Schema.String),
	}),
	subject: [
		{ field: "id", label: "Message" },
		{ field: "href", label: "Link" },
		{ field: "token", label: "Token" },
	],
});
export const Sync = defineQueue({ name: "sync", queue: { retryLimit: 0 }, schema: Schema.Struct({ key: Schema.String }) });
export const Private = defineQueue({ name: "private", schema: Schema.Struct({ id: Schema.Number }) });
export const Weekly = defineSchedule({ cron: "0 0 * * 1", name: "weekly" });
export const queues = [Mail, Sync, ScheduledWorker] as const;
