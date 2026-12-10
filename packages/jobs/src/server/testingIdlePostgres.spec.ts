import { Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { database } from "#test/postgres/database.ts";
import { enqueued, enqueuedUntil, idleWaitStarted, running, waiting } from "#test/postgres/traits.ts";
import { worker } from "#test/workers.ts";

const Reports = defineQueue({
	name: "reports",
	schema: Schema.Struct({ id: Schema.Number }),
	worker: { pollingIntervalSeconds: 0.5 },
});
const Emails = defineQueue({ name: "emails", schema: Reports.schema, worker: Reports.workerOptions });

database.it(
	"a producer's idle wait discovers every registered queue and waits for their workers to start and finish",
	[
		running("producer", [Reports, Emails]),
		enqueued(Reports, { id: 1 }, { as: "report", by: "producer" }),
		enqueued(Emails, { id: 2 }, { as: "email", by: "producer" }),
		idleWaitStarted("producer"),
	],
	function* ({ handled, idleWait, start, untilIdleWaitSettles }) {
		expect(yield* idleWait("producer")).toBe("still waiting");

		yield* start("worker", [worker(Reports, "succeeds"), worker(Emails, "succeeds")], { controller: "none" });
		yield* untilIdleWaitSettles("producer");

		yield* outcomes([
			["reports handled", () => handled(Reports), [{ id: 1 }]],
			["emails handled", () => handled(Emails), [{ id: 2 }]],
		]);
	},
);

for (const { schema, wrapped, offset } of [
	{ offset: 0, schema: "pgboss", wrapped: false },
	{ offset: 0, schema: "custom_jobs", wrapped: false },
	{ offset: 1000, schema: "pgboss", wrapped: false },
	{ offset: 0, schema: "pgboss", wrapped: true },
] as const) {
	database.it(
		`in ${schema} with the clock advanced by ${offset}ms, a producer${wrapped ? " with a wrapped client" : ""} waits for an active job in a separate worker client without a testing controller`,
		[
			running("producer", [Reports], { schema, ...(wrapped ? { wrapsClient: true } : {}) }),
			running("worker", [worker(Reports, { waitsFor: "report" })], { controller: "none", schema }),
			enqueued(Reports, { id: 42 }, { as: "report", by: "producer" }),
			waiting("report"),
			idleWaitStarted("producer"),
		],
		function* ({ idleWait, open, snapshot, timePasses, untilIdleWaitSettles }) {
			expect(yield* idleWait("producer")).toBe("still waiting");

			yield* timePasses(offset);
			yield* open("report");
			yield* untilIdleWaitSettles("producer");

			expect(yield* snapshot("producer", [Reports])).toStrictEqual([]);
		},
	);
}

database.it(
	"an idle wait ignores future jobs in its registered queues and ready jobs in unregistered queues",
	[
		running("producer", [Reports]),
		running("other producer", [Emails]),
		enqueued(Reports, { id: 1 }, { as: "later report", by: "producer", startAfter: 3600 }),
		enqueued(Emails, { id: 2 }, { as: "ready email", by: "other producer" }),
	],
	function* ({ snapshot, untilIdle }) {
		yield* untilIdle("producer");

		expect(yield* snapshot("producer", [Reports, Emails])).toStrictEqual([
			{ data: { id: 1 }, job: "later report", queue: "reports", starts: "later", state: "created" },
			{ data: { id: 2 }, job: "ready email", queue: "emails", starts: "by now", state: "created" },
		]);
	},
);

database.it(
	"running until idle works every registered queue, retries included, and returns the job that failed with its failure",
	[
		running("app", [worker(Reports, "succeeds"), worker(Emails, { fails: "smtp down" })], { controller: "test retries" }),
		enqueued(Reports, { id: 1 }, { as: "report" }),
		enqueued(Emails, { id: 2 }, { as: "email", retryLimit: 1 }),
	],
	function* ({ handled, runsUntilIdle }) {
		const failed = yield* runsUntilIdle("app");

		expect(failed).toStrictEqual([{ failure: "smtp down", job: "email", queue: "emails" }]);
		yield* outcomes([
			["reports handled", () => handled(Reports), [{ id: 1 }]],
			["email attempts", () => handled(Emails), [{ id: 2 }, { id: 2 }]],
		]);
	},
);

database.it(
	"running until idle leaves out a job that had already failed before the run",
	[
		running("app", [worker(Emails, { fails: "smtp down" })], { controller: "test retries" }),
		enqueuedUntil(Emails, { id: 1 }, { as: "earlier email", retryLimit: 0 }, "failed"),
		enqueued(Emails, { id: 2 }, { as: "email", retryLimit: 0 }),
	],
	function* ({ runsUntilIdle }) {
		expect(yield* runsUntilIdle("app")).toStrictEqual([{ failure: "smtp down", job: "email", queue: "emails" }]);
	},
);

database.it(
	"running until the named queues are idle works them and returns their failures while a job in another queue stays held",
	[
		running("app", [worker(Reports, { waitsFor: "report" }), worker(Emails, { fails: "smtp down" })], { controller: "test retries" }),
		enqueued(Reports, { id: 1 }, { as: "report" }),
		waiting("report"),
		enqueued(Emails, { id: 2 }, { as: "email", retryLimit: 0 }),
	],
	function* ({ handled, runsUntilIdle, snapshot }) {
		const failed = yield* runsUntilIdle("app", [Emails]);

		expect(failed).toStrictEqual([{ failure: "smtp down", job: "email", queue: "emails" }]);
		yield* outcomes([
			["emails handled", () => handled(Emails), [{ id: 2 }]],
			["the held report", () => snapshot("app", [Reports]), [{ job: "report", state: "active" }]],
		]);
	},
);

database.it(
	"running until idle that passes its 20 second budget fails with PgBossWaitError naming each unfinished job with its state and failure",
	[
		running("app", [worker(Reports, { waitsFor: "report" }), worker(Emails, { fails: "smtp down" })], { controller: "test retries" }),
		enqueued(Reports, { id: 1 }, { as: "report" }),
		enqueuedUntil(Emails, { id: 2 }, { as: "email", retryLimit: 0 }, "failed"),
		waiting("report"),
	],
	function* ({ budgetWaitResult, startIdleBudgetWait, timePasses }) {
		yield* startIdleBudgetWait("app");
		yield* timePasses("20 seconds");

		expect(yield* budgetWaitResult("app")).toStrictEqual({
			error: "PgBossWaitError",
			message: "Gave up after 20s waiting until every registered queue is idle; last seen: emails email failed (smtp down), reports report active",
		});
	},
);
