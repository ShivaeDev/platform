import { Schema } from "effect";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { command } from "@shivaedev/contract/operation.ts";
import { permissionMiddleware } from "@shivaedev/identity/permissionMiddleware.ts";
import { requirePermission } from "@shivaedev/identity/server/requirePermission.ts";
import { adminJobsWire } from "#generated/Jobs.ts";
import { jobsKeys } from "#jobs/keys.ts";
import { ReadJobs, RetryJobs } from "#permissions.ts";
import { Counts, DeadLettered, Detail, Failed, Health, Queues, Running } from "#server/jobsReads.ts";
import { RegisteredQueues } from "#server/RegisteredQueues.ts";

const Retry = command("retry", {
	invalidates: ({ queue, id }) => [
		jobsKeys.health.list,
		jobsKeys.counts.item(queue),
		jobsKeys.running.item(queue),
		jobsKeys.failed.item(queue),
		jobsKeys.deadLettered.item(queue),
		jobsKeys.job(queue).item(id),
	],
	payload: { id: Schema.String, queue: Schema.String },
	*run({ id, queue }) {
		yield* requirePermission(RetryJobs);
		yield* (yield* RegisteredQueues).retry(queue, id);
	},
});

const RunScheduleNow = command("runScheduleNow", {
	invalidates: ({ queue }) => [
		jobsKeys.health.list,
		jobsKeys.counts.item(queue),
		jobsKeys.running.item(queue),
		jobsKeys.failed.item(queue),
		jobsKeys.deadLettered.item(queue),
	],
	payload: { queue: Schema.String },
	*run({ queue }) {
		yield* requirePermission(RetryJobs);
		return yield* (yield* RegisteredQueues).runScheduleNow(queue);
	},
});

export const Jobs = defineModule({
	middleware: permissionMiddleware(ReadJobs),
	name: "admin.jobs",
	operations: [Queues, Health, Counts, Running, Failed, DeadLettered, Detail, Retry, RunScheduleNow],
	wire: adminJobsWire,
});
