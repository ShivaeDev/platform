import { Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { database } from "#test/postgres/database.ts";
import { enqueuedEarlier, enqueuedUntil, running } from "#test/postgres/traits.ts";
import { type Attempt, worker, workerBy } from "#test/workers.ts";

const Charges = defineQueue({
	name: "charges",
	queue: { retryBackoff: false, retryDelay: 0, retryLimit: 0 },
	schema: Schema.Struct({ id: Schema.Number }),
});
const Mistyped = defineQueue({ name: "charges", schema: Schema.Struct({ id: Schema.String }) });
const attempts: Readonly<Record<number, readonly Attempt[]>> = {
	1: [{ failsWith: { _tag: "ProviderRejected", status: 503, token: "provider-secret" } }],
	2: [{ defers: "Provider busy", until: "now" }, "succeeds"],
};
const failedLine = {
	annotations: { "job.attempt": 1, "job.outcome": "failed", "job.queue": "charges" },
	level: "Error",
	message: "Job attempt failed",
} as const;

database.it(
	"a failed or undecodable attempt logs one error line with its job, attempt and masked failure, while one that waits or succeeds logs none",
	[
		running("app", [workerBy(Charges, ({ id }, attempt) => attempts[id]?.[attempt] ?? "succeeds")]),
		enqueuedUntil(Charges, { id: 1 }, { as: "rejected charge" }, "failed"),
		enqueuedUntil(Charges, { id: 2 }, { as: "deferred charge" }, "completed"),
		enqueuedUntil(Mistyped, { id: "three" }, { as: "mistyped charge" }, "failed"),
	],
	function* ({ attemptCounts, recordedJobLog }) {
		yield* outcomes([
			["attempts", () => attemptCounts(Charges), { "deferred charge": 2, "rejected charge": 1 }],
			["deferred charge", () => recordedJobLog("deferred charge"), []],
			[
				"mistyped charge",
				() => recordedJobLog("mistyped charge"),
				[
					{
						...failedLine,
						annotations: { ...failedLine.annotations, "job.id": "mistyped charge" },
						failure: { direction: "decode", queue: "charges" },
					},
				],
			],
			[
				"rejected charge",
				() => recordedJobLog("rejected charge"),
				[
					{
						...failedLine,
						annotations: { ...failedLine.annotations, "job.id": "rejected charge" },
						failure: { _tag: "ProviderRejected", status: 503, token: "<redacted>" },
					},
				],
			],
		]);
	},
);

const Refunds = defineQueue({
	name: "refunds",
	queue: { retryBackoff: false, retryDelay: 0, retryLimit: 1 },
	schema: Schema.Struct({}),
});

database.it(
	"an attempt that will be retried is a warning, and the last one is the job's only error line",
	[
		running("app", [worker(Refunds, { fails: "Provider is down" }, { fails: "Provider is down" })]),
		enqueuedUntil(Refunds, {}, { as: "the refund" }, "failed"),
	],
	function* ({ recordedJobLog }) {
		expect(yield* recordedJobLog("the refund")).toMatchObject([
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
const jobSpan = { events: [], links: ["request"], name: "traced", parent: "no parent" };
const jobAttributes = { "job.id": "job 42", "job.name": "traced", "job.queue": "traced" };

database.it(
	"each attempt has a trace of its own that links to the request which sent the job, even after its sender stopped, and its logs carry the span",
	[enqueuedEarlier(Traced, { id: 42 }, { as: "job 42", underSpan: "request" })],
	function* ({ logContext, spans, start, untilJob }) {
		yield* start("worker", [worker(Traced, { fails: "Retry this job" }, { next: { logs: "Handled the job" }, step: "Payment.capture" })], {
			startsUnderLogAnnotations: { region: "eu" },
		});
		yield* untilJob("job 42", "completed");

		yield* outcomes([
			[
				"log line",
				() => logContext("Handled the job"),
				{ annotations: { "job.id": expect.any(String), "job.queue": "traced", region: "eu" }, span: "the Payment.capture span" },
			],
			[
				"spans",
				() => spans(),
				[
					expect.objectContaining({ links: [], name: "request", parent: "no parent", trace: "trace 1" }),
					expect.objectContaining({ links: [], name: "PgBossOperations.enqueue", parent: "request", trace: "trace 1" }),
					{
						...jobSpan,
						attributes: expect.objectContaining({ ...jobAttributes, "job.attempt": 1, "job.retry_count": 0 }),
						outcome: "failed with Retry this job",
						trace: "trace 2",
					},
					{
						...jobSpan,
						attributes: expect.objectContaining({ ...jobAttributes, "job.attempt": 2, "job.retry_count": 1 }),
						outcome: "succeeded",
						trace: "trace 3",
					},
					expect.objectContaining({ name: "Payment.capture", outcome: "succeeded", parent: "traced", trace: "trace 3" }),
				],
			],
		]);
	},
);

database.it(
	"an error of the pg-boss client is an error line that hides its secrets, and a restart of the database is only a warning",
	[running("app", [Traced], { startsUnderLogAnnotations: { token: "host-token" } })],
	function* ({ clientReports, loggedClientErrors, loggedWith, untilClientErrors }) {
		yield* clientReports("app", "background worker stopped: password=client-secret");
		yield* clientReports("app", "Connection terminated unexpectedly");
		yield* untilClientErrors(2);

		yield* outcomes([
			[
				"lines",
				() => loggedClientErrors(),
				[
					"Error: The jobs failed: background worker stopped: password=<redacted>",
					"Warn: The jobs lost PostgreSQL and connect again: Connection terminated unexpectedly",
				],
			],
			["logs with a secret", () => loggedWith(["client-secret", "host-token"]), []],
		]);
	},
);
