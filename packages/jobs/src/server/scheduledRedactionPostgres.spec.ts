import { Effect } from "effect";
import { expect } from "vitest";
import { defineSchedule } from "#server/defineSchedule.ts";
import { database } from "#test/postgres/database.ts";
import { controlled, running } from "#test/postgres/traits.ts";

const Nightly = defineSchedule({ cron: "17 3 * * *", name: "nightly", queue: { retryLimit: 0 } });

for (const { failure, logged } of [
	{ failure: "nightly failed: password=scheduled-secret", logged: "nightly failed: password=<redacted>" },
	{ failure: "nightly failed: provider unavailable; try again tomorrow", logged: "nightly failed: provider unavailable; try again tomorrow" },
]) {
	database.it(
		`a scheduled effect logs its failure as ${logged} before the worker logs its failed attempt`,
		[
			running("app", [Nightly.run(Effect.fail(new Error(failure)).pipe(Effect.tapCause(Effect.logError)))], { schedule: false }),
			controlled((testing) => testing.trigger(Nightly), "trigger the nightly schedule"),
		],
		function* ({ logged: logLines, untilIdle }) {
			yield* untilIdle("app");

			expect(yield* logLines("app")).toStrictEqual([
				{ level: "Info", message: "Worker ready to take jobs" },
				{ level: "Error", message: logged },
				{ level: "Error", message: "Job attempt failed" },
			]);
		},
	);
}
