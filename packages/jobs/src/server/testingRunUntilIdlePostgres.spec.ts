import { Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { database } from "#test/postgres/database.ts";
import { enqueued, enqueuedUntil, running, waiting } from "#test/postgres/traits.ts";
import { worker } from "#test/workers.ts";

const Reports = defineQueue({ name: "reports", schema: Schema.Struct({ id: Schema.Number }) });
const Emails = defineQueue({ name: "emails", schema: Reports.schema });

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
	"running until idle that passes its 20 second budget fails with PgBossWaitError naming the unfinished job",
	[
		running("app", [worker(Reports, { waitsFor: "report" })], { controller: "test retries" }),
		enqueued(Reports, { id: 1 }, { as: "report" }),
		waiting("report"),
	],
	function* ({ budgetWaitResult, startIdleBudgetWait, timePasses }) {
		yield* startIdleBudgetWait("app", "runs");
		yield* timePasses("20 seconds");

		expect(yield* budgetWaitResult("app")).toStrictEqual({
			error: "PgBossWaitError",
			message: "Gave up after 20s waiting until every registered queue is idle; last seen: reports report active",
		});
	},
);
