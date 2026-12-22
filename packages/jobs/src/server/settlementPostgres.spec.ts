import { Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { database } from "#test/postgres/database.ts";
import { storedTogether } from "#test/postgres/traits.ts";
import { type Attempt, workerBy } from "#test/workers.ts";

const Settled = defineQueue({
	name: "settlement",
	queue: { retryBackoff: false, retryDelay: 0, retryLimit: 1 },
	schema: Schema.Struct({ id: Schema.Number }),
});

const ids = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const batch = storedTogether(
	Settled,
	ids.map((id) => ({ as: `job ${id}`, data: { id } })),
);

const poisoned: Readonly<Record<number, Attempt>> = { 3: { fails: "Poison job" }, 5: { dies: "Poison job" }, 7: { failsWithText: "Poison job" } };

database.it(
	"a failure, a defect and a plain text failure in a batch of ten fail only their own jobs",
	[batch],
	function* ({ attemptCounts, job, start, storedStates, untilSettled }) {
		expect(Object.values(yield* storedStates("settlement"))).toStrictEqual(ids.map(() => "created"));

		yield* start("app", [workerBy(Settled, ({ id }) => poisoned[id] ?? "succeeds")]);
		yield* untilSettled(Settled, ids.length);

		const failed = expect.objectContaining({ error: "Error: Poison job", retryCount: 1, state: "failed" });
		yield* outcomes([
			["attempts", () => attemptCounts(Settled), Object.fromEntries(ids.map((id) => [`job ${id}`, id in poisoned ? 2 : 1]))],
			["job 3", () => job("job 3"), failed],
			["job 5", () => job("job 5"), failed],
			["job 7", () => job("job 7"), failed],
			[
				"stored states",
				() => storedStates("settlement"),
				Object.fromEntries(ids.map((id) => [`job ${id}`, id in poisoned ? "failed" : "completed"])),
			],
		]);
	},
);
