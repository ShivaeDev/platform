import { Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { deferralWritesFail } from "#test/runtime/deferralWritesFail.ts";
import { databaseStallsAfterBatchStart, running, runtime, settlementlessClient, storedJob } from "#test/runtime/kit.ts";
import { storedJob as stored } from "#test/runtime/storedJob.ts";
import { worker, workerBy } from "#test/workers.ts";

const Reports = defineQueue({ name: "reports", queue: { retryLimit: 0 }, schema: Schema.Struct({ id: Schema.Number }) });

runtime.it(
	"a later job with budget left still runs and completes after an expired job before it was skipped",
	[storedJob(stored("reports", "job-0", { id: 0 }, "failed")), running("app", [worker(Reports, "succeeds")])],
	function* ({ deliver, handled, settlements }) {
		yield* deliver("reports", [
			{ data: { id: 0 }, expireInSeconds: 1, id: "job-0", startedMillisAgo: 1500 },
			{ data: { id: 1 }, expireInSeconds: 3, id: "job-1", startedMillisAgo: 1500 },
		]);

		yield* outcomes([
			["handled payloads", () => handled("reports"), [{ id: 1 }]],
			["settlements", () => settlements(), ["job-1 completed"]],
		]);
	},
);

const threeJobs = [0, 1, 2].map((id) => ({ data: { id }, expireInSeconds: 60, id: `job-${id}` }));
const expiredByPgBoss = threeJobs.map(({ data, id }) => storedJob(stored("reports", id, data, "failed")));

runtime.it(
	"after pg-boss aborts the second job of a batch, the batch interrupts it, leaves it and the third job unsettled and logs nothing",
	[...expiredByPgBoss, running("app", [workerBy(Reports, ({ id }) => (id === 1 ? "hangs" : "succeeds"))])],
	function* ({ deliver, handled, interrupted, logged, settlements }) {
		yield* deliver("reports", threeJobs, { pgBossAborts: "job-1" });

		yield* outcomes([
			["handled payloads", () => handled("reports"), [{ id: 0 }, { id: 1 }]],
			["interrupted", () => interrupted(), ["job-1"]],
			["logs", () => logged(), [{ level: "Info", message: "Worker ready to take jobs" }]],
			["settlements", () => settlements(), ["job-0 completed"]],
		]);
	},
);

const deadlineThenGivenUp = [
	{ level: "Info", message: "Worker ready to take jobs" },
	{ level: "Error", message: "Job attempt hit its 1s deadline" },
	{
		level: "Error",
		message: expect.stringMatching(/^PgBossError: pg-boss settle for queue reports failed: TimeoutError: Operation timed out/u),
	},
];

runtime.it(
	"when a claim stays active after its job hit the deadline, the batch logs the deadline and gives up a second past it with a logged settle error, after at most ten reads",
	[storedJob(stored("reports", "job-1", { id: 1 }, "active")), running("app", [worker(Reports, "hangs")])],
	function* ({ batchAnswer, batchFailureMessage, claimReads, clockPasses, deliveryFinishes, deliveryReturned, logged, startsDelivering }) {
		yield* startsDelivering("reports", { data: { id: 1 }, expireInSeconds: 1, id: "job-1", startedMillisAgo: 900 });
		yield* clockPasses(1100);
		yield* deliveryFinishes();

		yield* outcomes([
			["batch", () => batchAnswer(), expect.stringMatching(/^rejected with settle reports failed with Operation timed out/u)],
			["batch returned", () => deliveryReturned(), "1 second after the batch deadline"],
			["logs", () => logged(), deadlineThenGivenUp],
			[
				"settle failure summary",
				() => batchFailureMessage(),
				expect.stringMatching(/^pg-boss settle for queue reports failed: TimeoutError: Operation timed out/u),
			],
		]);
		expect(yield* claimReads()).toBeLessThanOrEqual(10);
	},
);

runtime.it(
	"when the database stops answering after a job hits its deadline and leaves another behind, the batch still gives up a second past the deadline with a logged settle error and logs no deadline for the job whose clock it could not read",
	[databaseStallsAfterBatchStart, running("app", [workerBy(Reports, ({ id }) => (id === 1 ? "hangs" : "succeeds"))])],
	function* ({ batchAnswer, clockPasses, deliveryFinishes, deliveryReturned, logged, startsDelivering }) {
		yield* startsDelivering(
			"reports",
			{ data: { id: 1 }, expireInSeconds: 1, id: "job-1", startedMillisAgo: 900 },
			{ data: { id: 2 }, expireInSeconds: 1, id: "job-2", startedMillisAgo: 900 },
		);
		yield* clockPasses(1100);
		yield* deliveryFinishes();

		yield* outcomes([
			["batch", () => batchAnswer(), expect.stringMatching(/^rejected with settle reports failed with Operation timed out/u)],
			["batch returned", () => deliveryReturned(), "1 second after the batch deadline"],
			["logs", () => logged(), deadlineThenGivenUp],
		]);
	},
);

runtime.it(
	"a client that cannot complete or fail jobs runs a producer-only runtime but fails a worker's registration",
	[settlementlessClient],
	function* ({ start, startup }) {
		yield* start("producer", [Reports]);
		yield* start("worker", [worker(Reports, "succeeds")]);

		yield* outcomes([
			["producer", () => startup("producer"), "started"],
			["worker", () => startup("worker"), "register reports failed with This pg-boss client does not support complete and fail"],
		]);
	},
);

const Deferring = defineQueue({ name: "deferral-outage", schema: Schema.Struct({}) });

runtime.it(
	"a deferral the deferral store cannot write fails its job with a typed settle error",
	[deferralWritesFail, running("app", [worker(Deferring, { defers: "Provider quota" })])],
	function* ({ deliver, settlements }) {
		yield* deliver("deferral-outage", [{ data: {}, id: "job-1" }]);

		expect(yield* settlements()).toStrictEqual([
			expect.stringMatching(/^job-1 failed with PgBossError: pg-boss settle for queue deferral-outage failed:/u),
		]);
	},
);
