import { Effect, Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { inTurn, retryIn } from "#test/attempts.ts";
import { enqueued, enqueuedEarlier, jobsStory, reached, running } from "#test/jobsStory.ts";

const Charges = defineQueue({
	name: "charges",
	queue: { retryBackoff: false, retryDelay: 0, retryLimit: 0 },
	schema: Schema.Struct({ id: Schema.Number }),
});
const Mistyped = defineQueue({ name: "charges", schema: Schema.Struct({ id: Schema.String }) });
const rejection = { _tag: "ProviderRejected", status: 503, token: "provider-secret" };

function failedLine(job: string) {
	return {
		annotations: { "job.attempt": 1, "job.id": job, "job.outcome": "failed", "job.queue": "charges" },
		level: "Error",
		message: "Job attempt failed",
	} as const;
}

jobsStory.it(
	"a failed or undecodable attempt logs one error line with its job, attempt and masked failure, while one that waits or succeeds logs none",
	[
		running("app", [Charges.handle(({ id }) => (id === 1 ? Effect.fail(rejection) : inTurn(retryIn(0, "Provider busy"), Effect.void)))]),
		enqueued(Charges, { id: 1 }, { as: "rejected charge" }),
		reached("rejected charge", "failed"),
		enqueued(Charges, { id: 2 }, { as: "deferred charge" }),
		reached("deferred charge", "completed"),
		enqueued(Mistyped, { id: "three" }, { as: "mistyped charge" }),
		reached("mistyped charge", "failed"),
	],
	function* ({ attemptCounts, jobLogs }) {
		yield* outcomes([
			["attempts", () => attemptCounts(Charges), { "deferred charge": 2, "mistyped charge": 1, "rejected charge": 1 }],
			["deferred charge", () => jobLogs("deferred charge"), []],
			[
				"mistyped charge",
				() => jobLogs("mistyped charge"),
				[{ ...failedLine("mistyped charge"), failure: { direction: "decode", queue: "charges" } }],
			],
			["rejected charge", () => jobLogs("rejected charge"), [{ ...failedLine("rejected charge"), failure: { ...rejection, token: "<redacted>" } }]],
		]);
	},
);

const Refunds = defineQueue({
	name: "refunds",
	queue: { retryBackoff: false, retryDelay: 0, retryLimit: 1 },
	schema: Schema.Struct({}),
});

jobsStory.it(
	"an attempt that will be retried is a warning, and the last one is the job's only error line",
	[
		running("app", [Refunds.handle(() => Effect.fail("Provider is down"))]),
		enqueued(Refunds, {}, { as: "the refund" }),
		reached("the refund", "failed"),
	],
	function* ({ jobLogs }) {
		expect(yield* jobLogs("the refund")).toMatchObject([
			{ annotations: { "job.attempt": 1 }, level: "Warn", message: "Job attempt failed" },
			{ annotations: { "job.attempt": 2 }, level: "Error", message: "Job attempt failed" },
		]);
	},
);

const Traced = defineQueue({
	name: "traced",
	queue: { retryBackoff: false, retryDelay: 0, retryLimit: 1 },
	schema: Schema.Struct({ id: Schema.NumberFromString }),
});

jobsStory.it(
	"each attempt has a trace of its own that links to the request which sent the job, even after its sender stopped, and its logs carry the span",
	[
		enqueuedEarlier(Traced, { id: 42 }, { as: "job 42", underSpan: "request" }),
		running("worker", [Traced.handle(() => inTurn(Effect.fail("Retry this job"), Effect.withSpan(Effect.logInfo("Paid"), "Payment.capture")))], {
			annotations: { region: "eu" },
		}),
		reached("job 42", "completed"),
	],
	function* ({ jobLogs, spans }) {
		const attributes = { "job.id": "job 42", "job.name": "traced", "job.queue": "traced" };
		const attempt = { events: [], links: ["request"], name: "traced", parent: "no parent" };
		yield* outcomes([
			[
				"log",
				() => jobLogs("job 42"),
				[{ level: "Warn" }, { annotations: { "job.queue": "traced", region: "eu" }, message: "Paid", span: "Payment.capture" }],
			],
			[
				"spans",
				() => spans(),
				[
					{ links: [], name: "request", parent: "no parent", trace: "trace 1" },
					{ links: [], name: "PgBossOperations.enqueue", parent: "request", trace: "trace 1" },
					{
						...attempt,
						attributes: { ...attributes, "job.attempt": 1, "job.retry_count": 0 },
						outcome: "failed with Retry this job",
						trace: "trace 2",
					},
					{ ...attempt, attributes: { ...attributes, "job.attempt": 2, "job.retry_count": 1 }, outcome: "succeeded", trace: "trace 3" },
					{ name: "Payment.capture", outcome: "succeeded", parent: "traced", trace: "trace 3" },
				],
			],
		]);
	},
);

jobsStory.it(
	"an error of the pg-boss client is an error line that hides its secrets, and a restart of the database is only a warning",
	[running("app", [Traced], { annotations: { token: "host-token" } })],
	function* ({ clientReports, logged, loggedWith }) {
		yield* clientReports("app", "background worker stopped: password=client-secret");
		yield* clientReports("app", "Connection terminated unexpectedly");

		yield* outcomes([
			[
				"log",
				() => logged("app"),
				[
					{ level: "Error", message: ["The jobs failed", { message: "background worker stopped: password=<redacted>" }] },
					{ level: "Warn", message: ["The jobs lost PostgreSQL and connect again", { message: "Connection terminated unexpectedly" }] },
				],
			],
			["logs with a secret", () => loggedWith(["client-secret", "host-token"]), []],
		]);
	},
);
