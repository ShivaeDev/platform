import { Schema } from "effect";
import { expect } from "vitest";
import { defineQueue } from "#server/definition.ts";
import { database } from "#test/postgres/database.ts";
import { storedTogether } from "#test/postgres/traits.ts";
import { worker } from "#test/workers.ts";

const ids = Array.from({ length: 30 }, (_, id) => id);
const Backlog = defineQueue({ name: "backlog", schema: Schema.Struct({ id: Schema.Number }) });

database.it(
	"a worker with default settings drains a backlog of three full batches before its next poll",
	[
		storedTogether(
			Backlog,
			ids.map((id) => ({ as: `job ${id}`, data: { id } })),
		),
	],
	function* ({ attemptCounts, start, untilFinished }) {
		expect(yield* attemptCounts(Backlog)).toStrictEqual({});

		yield* start("app", [worker(Backlog, "succeeds")]);
		yield* untilFinished(Backlog, ids.length);

		expect(yield* attemptCounts(Backlog)).toStrictEqual(Object.fromEntries(ids.map((id) => [`job ${id}`, 1])));
	},
);
