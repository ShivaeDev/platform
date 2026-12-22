import { Schema } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { database } from "#test/postgres/database.ts";
import { storedTogether } from "#test/postgres/traits.ts";
import { workerBy } from "#test/workers.ts";

const Expiring = defineQueue({
	name: "batch-expiry",
	queue: { retryBackoff: false, retryDelay: 0, retryLimit: 1 },
	schema: Schema.Struct({ id: Schema.Number }),
	worker: { batchSize: 4 },
});

const batch = storedTogether(
	Expiring,
	[0, 1, 2, 3].map((id) => ({ as: `job ${id}`, data: { id }, expireInSeconds: id === 0 || id === 3 ? 4 : 1, priority: 10 - id })),
);
const hangingOnce = workerBy(Expiring, ({ id }, attempt) => (id === 1 && attempt === 0 ? "hangs" : "succeeds"));

database.it(
	"a job that outlives its deadline is interrupted at it, and it and the rest of its batch run again once they expire, never alongside a first attempt",
	[batch],
	function* ({
		attemptCounts,
		attempts,
		interruptions,
		overlappingAttempts,
		start,
		storedStates,
		timePasses,
		untilAttempts,
		untilInterrupted,
		untilSettled,
	}) {
		yield* start("app", [hangingOnce], { handsBatchesOver: "by priority" });
		yield* untilAttempts(Expiring, 2);
		yield* timePasses("1 second");
		yield* untilInterrupted(Expiring, 1);

		yield* outcomes([
			["attempts", () => attempts(Expiring), ["job 0", "job 1"]],
			["interruptions", () => interruptions(Expiring), ["job 1 at or after its deadline"]],
			["stored states", () => storedStates("batch-expiry"), { "job 0": "completed", "job 1": "active", "job 2": "active", "job 3": "active" }],
		]);

		yield* timePasses("3 seconds");
		yield* timePasses("500 millis");
		yield* untilSettled(Expiring, 4);

		yield* outcomes([
			["attempts", () => attemptCounts(Expiring), { "job 0": 1, "job 1": 2, "job 2": 1, "job 3": 1 }],
			["overlapping attempts", () => overlappingAttempts(), []],
			[
				"stored states",
				() => storedStates("batch-expiry"),
				{ "job 0": "completed", "job 1": "completed", "job 2": "completed", "job 3": "completed" },
			],
		]);
	},
);
