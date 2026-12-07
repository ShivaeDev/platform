import { Schema } from "effect";
import { expect } from "vitest";
import { defineQueue } from "#server/definition.ts";
import { database } from "#test/postgres/database.ts";
import { enqueuedEarlier } from "#test/postgres/traits.ts";
import { worker } from "#test/workers.ts";

const Traced = defineQueue({
	name: "tracing",
	queue: { retryBackoff: false, retryDelay: 0, retryLimit: 1 },
	schema: Schema.Struct({ id: Schema.NumberFromString }),
	worker: { pollingIntervalSeconds: 0.5 },
});

const firstAttempt = { "job.attempt": 1, "job.id": "job 42", "job.name": "tracing", "job.queue": "tracing", "job.retry_count": 0 };

database.it(
	"enqueue traces storage while a job outside a caller span runs under a root job span with its job attributes and step",
	[enqueuedEarlier(Traced, { id: 42 }, { as: "job 42" })],
	function* ({ spans, start, untilJob }) {
		expect((yield* spans()).map(({ name }) => name)).toStrictEqual(["PgBossOperations.enqueue"]);

		yield* start("worker", [worker(Traced, { next: "succeeds", step: "Tracing.step" })]);
		yield* untilJob("job 42", "completed");

		expect(yield* spans()).toStrictEqual([
			expect.objectContaining({ name: "PgBossOperations.enqueue", outcome: "succeeded", parent: "no parent", trace: "trace 1" }),
			{
				attributes: expect.objectContaining(firstAttempt),
				events: [],
				links: [],
				name: "tracing",
				outcome: "succeeded",
				parent: "no parent",
				trace: "trace 2",
			},
			expect.objectContaining({ name: "Tracing.step", outcome: "succeeded", parent: "tracing", trace: "trace 2" }),
		]);
	},
);

database.it(
	"enqueue traces storage under its request and the job links to that request after its producer has stopped",
	[enqueuedEarlier(Traced, { id: 42 }, { as: "job 42", underSpan: "request" })],
	function* ({ spans, start, untilJob }) {
		expect((yield* spans()).map(({ name }) => name)).toStrictEqual(["request", "PgBossOperations.enqueue"]);

		yield* start("worker", [worker(Traced, "succeeds")]);
		yield* untilJob("job 42", "completed");

		expect((yield* spans()).map(({ links, name, parent, trace }) => ({ links, name, parent, trace }))).toStrictEqual([
			{ links: [], name: "request", parent: "no parent", trace: "trace 1" },
			{ links: [], name: "PgBossOperations.enqueue", parent: "request", trace: "trace 1" },
			{ links: ["request"], name: "tracing", parent: "no parent", trace: "trace 2" },
		]);
	},
);

database.it(
	"a retried job gets a new root span for each attempt, each linked to the request",
	[enqueuedEarlier(Traced, { id: 42 }, { as: "job 42", underSpan: "request" })],
	function* ({ spans, start, untilJob }) {
		yield* start("worker", [worker(Traced, { fails: "Retry this job" }, "succeeds")]);
		yield* untilJob("job 42", "completed");

		expect(
			(yield* spans())
				.filter(({ name }) => name === "tracing")
				.map(({ attributes, links, outcome, trace }) => ({ attempt: attributes["job.attempt"], links, outcome, trace })),
		).toStrictEqual([
			{ attempt: 1, links: ["request"], outcome: "failed with Retry this job", trace: "trace 2" },
			{ attempt: 2, links: ["request"], outcome: "succeeded", trace: "trace 3" },
		]);
	},
);

database.it(
	"a handler's log line carries its job span and the log annotations its worker started under",
	[enqueuedEarlier(Traced, { id: 42 }, { as: "job 42" })],
	function* ({ logContext, start, untilJob }) {
		expect(yield* logContext("Handled traced job")).toBe("not logged");

		yield* start("worker", [worker(Traced, { logs: "Handled traced job" })], { startsUnderLogAnnotations: { worker: "traced-worker" } });
		yield* untilJob("job 42", "completed");

		expect(yield* logContext("Handled traced job")).toStrictEqual({ annotations: { worker: "traced-worker" }, span: "the tracing span" });
	},
);
