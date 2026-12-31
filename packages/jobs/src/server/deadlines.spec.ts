import { Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { database } from "#test/postgres/database.ts";
import { claimedByVanishedWorker, enqueued, joined, running, waiting } from "#test/postgres/traits.ts";
import { worker, workerBy } from "#test/workers.ts";

const Charges = defineQueue({
	name: "charges",
	queue: { expireInSeconds: 60, retryBackoff: false, retryDelay: 0, retryLimit: 1 },
	schema: Schema.Struct({ id: Schema.Number }),
});

const Imports = defineQueue({ name: "imports", queue: { retryBackoff: false, retryDelay: 0 }, schema: Schema.Struct({ id: Schema.Number }) });

database.it(
	"a job whose worker process vanished runs again on another worker after a minute of silence, and not before",
	[
		running("web server", [Imports]),
		enqueued(Imports, { id: 42 }, { as: "import 42", by: "web server" }),
		claimedByVanishedWorker("import 42"),
		joined("next worker", [worker(Imports, "succeeds")]),
	],
	function* ({ attempts, enqueue, job, monitorPasses, timePasses, untilJob }) {
		yield* timePasses("59 seconds");
		yield* monitorPasses("imports");
		yield* enqueue("next worker", Imports, { id: 43 }, { as: "import 43" });
		yield* untilJob("import 43", "completed");

		yield* outcomes([
			["attempts", () => attempts(Imports), ["import 43"]],
			["import 42", () => job("import 42"), expect.objectContaining({ state: "active" })],
		]);

		yield* timePasses("1 minute");
		yield* monitorPasses("imports");
		yield* untilJob("import 42", "completed");

		yield* outcomes([
			["attempts", () => attempts(Imports), ["import 43", "import 42"]],
			["import 42", () => job("import 42"), expect.objectContaining({ data: { id: 42 }, retryCount: 1, state: "completed" })],
		]);
	},
);

database.it(
	"a job that was given up on while its handler still ran stops there before it runs again",
	[running("app", [worker(Imports, "hangs", "succeeds")]), enqueued(Imports, { id: 42 }, { as: "import 42" })],
	function* ({ attemptCounts, countsAsAbandoned, overlappingAttempts, timePasses, untilAttempts, untilInterrupted, untilJob }) {
		yield* untilAttempts(Imports, 1);
		yield* countsAsAbandoned("import 42");
		yield* timePasses("30 seconds");
		yield* untilInterrupted(Imports, 1);
		yield* untilJob("import 42", "completed");

		yield* outcomes([
			["attempts", () => attemptCounts(Imports), { "import 42": 2 }],
			["overlapping attempts", () => overlappingAttempts(), []],
		]);
	},
);

database.it(
	"a job that outlives its deadline is interrupted at it, and runs again once its handler has ended",
	[running("app", [worker(Charges, "hangs", "succeeds")]), enqueued(Charges, { id: 42 }, { as: "charge 42" })],
	function* ({ attemptCounts, interruptions, job, overlappingAttempts, recordedJobLog, timePasses, untilAttempts, untilInterrupted, untilJob }) {
		yield* untilAttempts(Charges, 1);
		yield* timePasses("59 seconds");

		yield* outcomes([
			["interruptions", () => interruptions(Charges), []],
			["charge 42", () => job("charge 42"), expect.objectContaining({ state: "active" })],
		]);

		yield* timePasses("1 second");
		yield* untilInterrupted(Charges, 1);
		yield* untilJob("charge 42", "completed");

		yield* outcomes([
			["attempts", () => attemptCounts(Charges), { "charge 42": 2 }],
			["overlapping attempts", () => overlappingAttempts(), []],
			["log", () => recordedJobLog("charge 42"), [{ level: "Warn", message: "Job attempt hit its 60s deadline" }]],
		]);
	},
);

database.it(
	"a job that waited behind a slow one still has its whole minute",
	[
		running("app", [workerBy(Charges, ({ id }) => ({ waitsFor: `bank ${id}` }))]),
		enqueued(Charges, { id: 1 }, { as: "charge 1" }),
		waiting("bank 1", "charge 1 waits for its bank"),
		enqueued(Charges, { id: 2 }, { as: "charge 2" }),
	],
	function* ({ attempts, open, storedStates, timePasses, untilJob, untilWaiting }) {
		yield* timePasses("50 seconds");
		yield* open("bank 1");
		yield* untilJob("charge 1", "completed");
		yield* untilWaiting("bank 2");
		yield* timePasses("50 seconds");
		yield* open("bank 2");
		yield* untilJob("charge 2", "completed");

		yield* outcomes([
			["attempts", () => attempts(Charges), ["charge 1", "charge 2"]],
			["stored states", () => storedStates("charges"), { "charge 1": "completed", "charge 2": "completed" }],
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

		yield* unlockTable();
		yield* timePasses("1 minute");
		yield* untilJob("charge 42", "completed");

		yield* outcomes([
			["attempts", () => attemptCounts(Charges), { "charge 42": 2 }],
			["overlapping attempts", () => overlappingAttempts(), []],
		]);
	},
);
