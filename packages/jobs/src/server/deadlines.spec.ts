import { Effect, Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { inTurn, waitsAt } from "#test/attempts.ts";
import { enqueued, enqueuedEarlier, jobsStory, running, waiting } from "#test/jobsStory.ts";

const Numbered = Schema.Struct({ id: Schema.Number });
const Charges = defineQueue({ name: "charges", queue: { expireInSeconds: 60, retryBackoff: false, retryDelay: 0, retryLimit: 1 }, schema: Numbered });
const Imports = defineQueue({ name: "imports", queue: { retryBackoff: false, retryDelay: 0 }, schema: Numbered });

jobsStory.it(
	"a job whose worker process vanished runs again on another worker after a minute of silence, and not before",
	[enqueuedEarlier(Imports, { id: 42 }, { as: "import 42" })],
	function* ({ attempts, claimedByVanishedWorker, enqueue, job, monitorPasses, start, timePasses, untilJob }) {
		yield* claimedByVanishedWorker("import 42");
		yield* start("next worker", [Imports.handle(() => Effect.void)]);
		yield* timePasses("59 seconds");
		yield* monitorPasses("imports");
		yield* enqueue("next worker", Imports, { id: 43 }, { as: "import 43" });
		yield* untilJob("import 43", "completed");

		yield* outcomes([
			["attempts", () => attempts(Imports), ["import 43"]],
			["import 42", () => job("import 42"), { state: "active" }],
		]);

		yield* timePasses("1 minute");
		yield* monitorPasses("imports");
		yield* untilJob("import 42", "completed");

		yield* outcomes([
			["attempts", () => attempts(Imports), ["import 43", "import 42"]],
			["import 42", () => job("import 42"), { data: { id: 42 }, retryCount: 1 }],
		]);
	},
);

const hangsOnce = inTurn(Effect.never, Effect.void);

jobsStory.it(
	"a job that was given up on while its handler still ran stops there before it runs again",
	[running("app", [Imports.handle(() => hangsOnce)]), enqueued(Imports, { id: 42 }, { as: "import 42" })],
	function* ({ attempts, overlappingAttempts, pgBossFails, timePasses, untilAttempts, untilJob }) {
		yield* untilAttempts(Imports, 1);
		yield* pgBossFails("import 42");
		yield* timePasses("30 seconds");
		yield* untilAttempts(Imports, 1, "ended");
		yield* untilJob("import 42", "completed");

		yield* outcomes([
			["attempts", () => attempts(Imports), ["import 42", "import 42"]],
			["overlapping attempts", () => overlappingAttempts(), []],
		]);
	},
);

jobsStory.it(
	"a job that outlives its deadline is interrupted at it, and runs again once its handler has ended",
	[running("app", [Charges.handle(() => hangsOnce)]), enqueued(Charges, { id: 42 }, { as: "charge 42" })],
	function* ({ attempts, interruptions, job, jobLogs, overlappingAttempts, timePasses, untilAttempts, untilJob }) {
		yield* untilAttempts(Charges, 1);
		yield* timePasses("59 seconds");

		yield* outcomes([
			["interruptions", () => interruptions(Charges), []],
			["charge 42", () => job("charge 42"), { state: "active" }],
		]);

		yield* timePasses("1 second");
		yield* untilJob("charge 42", "completed");

		yield* outcomes([
			["attempts", () => attempts(Charges), ["charge 42", "charge 42"]],
			["interruptions", () => interruptions(Charges), ["charge 42 at or after its deadline"]],
			["overlapping attempts", () => overlappingAttempts(), []],
			["log", () => jobLogs("charge 42"), [{ level: "Warn", message: "Job attempt hit its 60s deadline" }]],
		]);
	},
);

jobsStory.it(
	"a job that waited behind a slow one still has its whole minute",
	[
		running("app", [Charges.handle(({ id }) => waitsAt(`bank ${id}`))]),
		enqueued(Charges, { id: 1 }, { as: "charge 1" }),
		waiting("bank 1"),
		enqueued(Charges, { id: 2 }, { as: "charge 2" }),
	],
	function* ({ attempts, open, timePasses, untilJob, untilWaiting }) {
		yield* timePasses("50 seconds");
		yield* open("bank 1");
		yield* untilJob("charge 1", "completed");
		yield* untilWaiting("bank 2");
		yield* timePasses("50 seconds");
		yield* open("bank 2");
		yield* untilJob("charge 2", "completed");

		expect(yield* attempts(Charges)).toStrictEqual(["charge 1", "charge 2"]);
	},
);

jobsStory.it(
	"a job whose deadline passes while a lock blocks the jobs table runs again once the lock is gone",
	[running("app", [Charges.handle(() => hangsOnce)]), enqueued(Charges, { id: 42 }, { as: "charge 42" })],
	function* ({ attempts, locksJobs, overlappingAttempts, runtimeTimePasses, timePasses, untilAttempts, untilJob }) {
		yield* untilAttempts(Charges, 1);
		const lock = yield* locksJobs();
		yield* runtimeTimePasses("1 minute");
		yield* untilAttempts(Charges, 1, "ended");

		yield* lock.release;
		yield* timePasses("1 minute");
		yield* untilJob("charge 42", "completed");

		yield* outcomes([
			["attempts", () => attempts(Charges), ["charge 42", "charge 42"]],
			["overlapping attempts", () => overlappingAttempts(), []],
		]);
	},
);
