import { DateTime, Schema } from "effect";
import { expect } from "vitest";
import { defineQueue } from "#server/definition.ts";
import { database } from "#test/postgres/database.ts";
import { databaseTimeAt, storedTogether } from "#test/postgres/traits.ts";
import { worker } from "#test/workers.ts";

const Reports = defineQueue({ name: "claim-clock", schema: Schema.Struct({ title: Schema.String }) });

database.it(
	"an expiring job completes with its full budget when the worker's clock is decades ahead of PostgreSQL's",
	[databaseTimeAt("2026-01-01"), storedTogether(Reports, [{ as: "report", data: { title: "Quarterly report" }, expireInSeconds: 60 }])],
	function* ({ remainingBudgets, start, untilJob }) {
		yield* start("app", [worker(Reports, "succeeds")]);
		yield* untilJob("report", "completed");

		expect(yield* remainingBudgets(Reports)).toStrictEqual([expect.closeTo(60_000, -3)]);
	},
	{ clock: DateTime.makeUnsafe("2100-01-01") },
);
