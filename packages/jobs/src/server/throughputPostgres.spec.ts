import { Schema } from "effect";
import type { WorkOptions } from "pg-boss";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { database } from "#test/postgres/database.ts";
import { storedTogether } from "#test/postgres/traits.ts";
import { worker } from "#test/workers.ts";

const ids = Array.from({ length: 30 }, (_, id) => id);

const settings: readonly { readonly concurrency: number; readonly name: string; readonly options: WorkOptions }[] = [
	{ concurrency: 1, name: "default worker settings", options: {} },
	{ concurrency: 5, name: "a batch size of one and a local concurrency of five", options: { batchSize: 1, localConcurrency: 5 } },
];

for (const { concurrency, name, options } of settings) {
	const Backlog = defineQueue({ name: "backlog", schema: Schema.Struct({ id: Schema.Number }), worker: options });
	const backlog = storedTogether(
		Backlog,
		ids.map((id) => ({ as: `job ${id}`, data: { id } })),
	);

	database.it(
		`a worker with ${name} drains a backlog of thirty jobs before its next poll`,
		[backlog],
		function* ({ attemptCounts, mostRunningAtOnce, start, untilFinished }) {
			expect(yield* attemptCounts(Backlog)).toStrictEqual({});

			yield* start("app", [worker(Backlog, { waitsUntilRunning: concurrency })]);
			yield* untilFinished(Backlog, ids.length);

			yield* outcomes([
				["attempts", () => attemptCounts(Backlog), Object.fromEntries(ids.map((id) => [`job ${id}`, 1]))],
				["most running at once", () => mostRunningAtOnce(Backlog), concurrency],
			]);
		},
	);
}
