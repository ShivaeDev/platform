import { Effect, Layer, Schema } from "effect";
import { McpServer, Tool, Toolkit } from "effect/ai";
import { SqlClient } from "effect/sql";
import { InternalServerError, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { JobFailure } from "@shivaedev/jobs/JobFailure.ts";
import { toolHandlers } from "@shivaedev/mcp/toolHandlers.ts";
import { ErrorsRow } from "#errors/Row.ts";
import { ReadErrors, ReadJobs } from "#permissions.ts";
import { listErrors } from "#server/appErrors.ts";
import { RegisteredQueues } from "#server/RegisteredQueues.ts";

// A client cuts a long answer off, and a reason may be 4000 characters long.
const NEWEST_ERRORS = 20;
const NEWEST_JOBS = 5;

const Outage = Schema.Union([ServiceUnavailable, InternalServerError]);

const ListErrors = Tool.make("list_app_errors", {
	dependencies: [SqlClient.SqlClient],
	description: `List the ${NEWEST_ERRORS} errors of this app that happened last, latest first: what failed and where, how often, when first and last, and the reason of the last time. An error stays on the list until somebody marks it as repaired on the Errors page.`,
	failure: Outage,
	success: Schema.Struct({
		errors: Schema.Array(Schema.Struct({ ...ErrorsRow.fields, firstAt: Schema.DateTimeUtcFromString, lastAt: Schema.DateTimeUtcFromString })),
	}),
})
	.annotate(Tool.Title, "List the app's errors")
	.annotate(Tool.Readonly, true);

const ListFailedJobs = Tool.make("list_failed_jobs", {
	dependencies: [RegisteredQueues],
	description: `List the background jobs of this app that failed, by queue: how many failed, and for the newest ${NEWEST_JOBS} why, when and after how many attempts. It leaves out what the jobs were about, which the Jobs page shows.`,
	failure: Outage,
	success: Schema.Struct({
		queues: Schema.Array(
			Schema.Struct({
				failedCount: Schema.Int,
				newest: Schema.Array(
					Schema.Struct({
						attempt: Schema.Int,
						createdAt: Schema.DateTimeUtcFromString,
						failedAt: Schema.OptionFromNullOr(Schema.DateTimeUtcFromString),
						failure: Schema.NullOr(JobFailure),
						id: Schema.String,
					}),
				),
				queue: Schema.String,
			}),
		),
	}),
})
	.annotate(Tool.Title, "List failed jobs")
	.annotate(Tool.Readonly, true);

const ErrorTools = Toolkit.make(ListErrors);
const JobTools = Toolkit.make(ListFailedJobs);

const errorHandlers = toolHandlers(ErrorTools, {
	"list_app_errors": () => Effect.map(listErrors, (errors) => ({ errors: errors.slice(0, NEWEST_ERRORS) })),
});

const jobHandlers = toolHandlers(JobTools, {
	"list_failed_jobs": Effect.fnUntraced(function* () {
		const registered = yield* RegisteredQueues;
		const health = yield* registered.health();
		const failing = health.jobs.filter(({ failedCount }) => failedCount > 0);
		const queues = yield* Effect.forEach(failing, ({ failedCount, name: queue }) =>
			Effect.gen(function* () {
				const { jobs } = yield* registered.failedJobs(queue, { limit: NEWEST_JOBS });
				const newest = jobs.map(({ attempt, completedOn, createdOn, id, output }) => ({
					attempt,
					createdAt: createdOn,
					failedAt: completedOn,
					failure: output,
					id,
				}));
				return { failedCount, newest, queue };
			}),
		);
		return { queues };
	}),
});

export const adminTools = [
	{ permission: ReadErrors, tools: McpServer.toolkit(ErrorTools).pipe(Layer.provide(errorHandlers)) },
	{ permission: ReadJobs, tools: McpServer.toolkit(JobTools).pipe(Layer.provide(jobHandlers)) },
] as const;
