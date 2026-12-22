import { DateTime, Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { database } from "#test/postgres/database.ts";
import { claimedByVanishedWorker, databaseTimeAt, enqueued, joined, running, storedTogether, waiting } from "#test/postgres/traits.ts";
import { worker, workerBy } from "#test/workers.ts";

const Charges = defineQueue({
	name: "charges",
	queue: { expireInSeconds: 60, retryBackoff: false, retryDelay: 0, retryLimit: 1 },
	schema: Schema.Struct({ id: Schema.Number }),
});

database.it(
	"a job whose worker process vanished runs again on another worker once its claim expires, and not before",
	[
		storedTogether(Charges, [{ as: "charge 42", data: { id: 42 } }]),
		claimedByVanishedWorker("charge 42"),
		joined("next worker", [worker(Charges, "succeeds")]),
	],
	function* ({ attempts, enqueue, job, monitorPasses, timePasses, untilJob }) {
		yield* timePasses("59 seconds");
		yield* monitorPasses("charges");
		yield* enqueue("next worker", Charges, { id: 43 }, { as: "charge 43" });
		yield* untilJob("charge 43", "completed");

		yield* outcomes([
			["attempts", () => attempts(Charges), ["charge 43"]],
			["charge 42", () => job("charge 42"), expect.objectContaining({ state: "active" })],
		]);

		yield* timePasses("2 minutes");
		yield* monitorPasses("charges");
		yield* untilJob("charge 42", "completed");

		yield* outcomes([
			["attempts", () => attempts(Charges), ["charge 43", "charge 42"]],
			["charge 42", () => job("charge 42"), expect.objectContaining({ data: { id: 42 }, retryCount: 1, state: "completed" })],
		]);
	},
);

const Expiring = defineQueue({
	name: "expiring",
	queue: { retryBackoff: false, retryDelay: 0, retryLimit: 1 },
	schema: Schema.Struct({ id: Schema.Number }),
	worker: { batchSize: 4 },
});

database.it(
	"a job that outlives its deadline is interrupted at it, and it and the rest of its batch run again once they expire, never alongside a first attempt",
	[
		storedTogether(
			Expiring,
			[0, 1, 2, 3].map((id) => ({ as: `job ${id}`, data: { id }, expireInSeconds: id === 0 || id === 3 ? 4 : 1, priority: 10 - id })),
		),
	],
	function* ({
		attemptCounts,
		attempts,
		interruptions,
		overlappingAttempts,
		recordedJobLog,
		start,
		storedStates,
		timePasses,
		untilAttempts,
		untilInterrupted,
		untilSettled,
	}) {
		yield* start("app", [workerBy(Expiring, ({ id }, attempt) => (id === 1 && attempt === 0 ? "hangs" : "succeeds"))], {
			handsBatchesOver: "by priority",
		});
		yield* untilAttempts(Expiring, 2);
		yield* timePasses("1 second");
		yield* untilInterrupted(Expiring, 1);

		yield* outcomes([
			["attempts", () => attempts(Expiring), ["job 0", "job 1"]],
			["interruptions", () => interruptions(Expiring), ["job 1 at or after its deadline"]],
			["stored states", () => storedStates("expiring"), { "job 0": "completed", "job 1": "active", "job 2": "active", "job 3": "active" }],
		]);

		yield* timePasses("3 seconds");
		yield* timePasses("500 millis");
		yield* untilSettled(Expiring, 4);

		const deadlineLine = expect.objectContaining({ level: "Error", message: "Job attempt hit its 1s deadline" });
		yield* outcomes([
			["attempts", () => attemptCounts(Expiring), { "job 0": 1, "job 1": 2, "job 2": 1, "job 3": 1 }],
			["overlapping attempts", () => overlappingAttempts(), []],
			["stored states", () => storedStates("expiring"), Object.fromEntries([0, 1, 2, 3].map((id) => [`job ${id}`, "completed"]))],
			["log of the interrupted job", () => recordedJobLog("job 1"), [deadlineLine]],
			["log of a job its batch left behind", () => recordedJobLog("job 2"), [deadlineLine]],
		]);
	},
);

const Batched = defineQueue({
	name: "batched",
	queue: { retryLimit: 0 },
	schema: Schema.Struct({ id: Schema.Number }),
	worker: { batchSize: 3 },
});

database.it(
	"a job whose time ran out behind an earlier one in its batch is not started but fails at its expiry, and the next one with time left still runs",
	[
		storedTogether(Batched, [
			{ as: "long job", data: { id: 0 }, expireInSeconds: 4, priority: 10 },
			{ as: "late job", data: { id: 1 }, expireInSeconds: 1, priority: 9 },
			{ as: "patient job", data: { id: 2 }, expireInSeconds: 4, priority: 8 },
		]),
		running("app", [workerBy(Batched, ({ id }) => (id === 0 ? { waitsFor: "long" } : "succeeds"))], { handsBatchesOver: "by priority" }),
		waiting("long", "the long job's handler is running"),
	],
	function* ({ attempts, open, recordedJobLog, storedStates, timePasses, untilJob }) {
		yield* timePasses("1 second");
		yield* open("long");
		yield* untilJob("patient job", "completed");
		yield* timePasses("3 seconds");
		yield* timePasses("500 millis");
		yield* untilJob("late job", "failed");

		yield* outcomes([
			["attempts", () => attempts(Batched), ["long job", "patient job"]],
			["stored states", () => storedStates("batched"), { "late job": "failed", "long job": "completed", "patient job": "completed" }],
			["late job log", () => recordedJobLog("late job"), [{ level: "Error", message: "Job attempt hit its 1s deadline" }]],
		]);
	},
);

database.it(
	"a job that pg-boss times out before the worker's own clock reaches the deadline is interrupted, and logs its deadline once",
	[running("app", [worker(Charges, "hangs", "succeeds")]), enqueued(Charges, { id: 42 }, { as: "charge 42" })],
	function* ({
		attemptCounts,
		overlappingAttempts,
		pgBossClockPasses,
		recordedJobLog,
		runtimeClockCatchesUp,
		timePasses,
		untilAttempts,
		untilInterrupted,
		untilJob,
	}) {
		yield* untilAttempts(Charges, 1);
		yield* pgBossClockPasses("1 minute");
		yield* untilJob("charge 42", "retry");
		yield* untilInterrupted(Charges, 1);
		yield* runtimeClockCatchesUp("1 minute");
		yield* timePasses("1 minute");
		yield* untilJob("charge 42", "completed");

		yield* outcomes([
			["attempts", () => attemptCounts(Charges), { "charge 42": 2 }],
			["overlapping attempts", () => overlappingAttempts(), []],
			["log", () => recordedJobLog("charge 42"), [{ level: "Error", message: "Job attempt hit its 60s deadline" }]],
		]);
	},
);

database.it(
	"a job whose deadline passes while a lock blocks the jobs table runs again once the lock is gone",
	[running("app", [worker(Charges, "hangs", "succeeds")]), enqueued(Charges, { id: 42 }, { as: "charge 42" })],
	function* ({
		attemptCounts,
		lockTable,
		overlappingAttempts,
		runtimeClockCatchesUp,
		timePasses,
		unlockTable,
		untilAttempts,
		untilInterrupted,
		untilJob,
	}) {
		yield* untilAttempts(Charges, 1);
		yield* lockTable("job");
		yield* runtimeClockCatchesUp("1 minute");
		yield* untilInterrupted(Charges, 1);
		yield* runtimeClockCatchesUp("1 minute");

		yield* unlockTable();
		yield* timePasses("1 minute");
		yield* untilJob("charge 42", "completed");

		yield* outcomes([
			["attempts", () => attemptCounts(Charges), { "charge 42": 2 }],
			["overlapping attempts", () => overlappingAttempts(), []],
		]);
	},
);

const Reports = defineQueue({ name: "reports", schema: Schema.Struct({ title: Schema.String }) });

database.it(
	"a job keeps its full time budget when the worker's clock is decades ahead of PostgreSQL's",
	[databaseTimeAt("2026-01-01"), storedTogether(Reports, [{ as: "report", data: { title: "Quarterly report" }, expireInSeconds: 60 }])],
	function* ({ remainingBudgets, start, untilJob }) {
		yield* start("app", [worker(Reports, "succeeds")]);
		yield* untilJob("report", "completed");

		expect(yield* remainingBudgets(Reports)).toStrictEqual([expect.closeTo(60_000, -3)]);
	},
	{ clock: DateTime.makeUnsafe("2100-01-01") },
);
