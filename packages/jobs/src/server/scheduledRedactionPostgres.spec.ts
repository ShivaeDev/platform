import { Effect } from "effect";
import { expect } from "vitest";
import { defineSchedule } from "#server/defineSchedule.ts";
import { database } from "#test/postgres/database.ts";
import { running } from "#test/postgres/traits.ts";

const Nightly = defineSchedule({ cron: "17 3 * * *", name: "nightly", queue: { retryLimit: 0 } });
const leaking = Nightly.run(Effect.fail(new Error("nightly failed: password=scheduled-secret")).pipe(Effect.tapCause(Effect.logError)));

database.it(
	"a scheduled effect that logs its own failure logs it without the password",
	[running("app", [leaking], { schedule: false })],
	function* ({ logged, runScheduleNow, untilIdle }) {
		yield* runScheduleNow("app", Nightly, "nightly run");
		yield* untilIdle("app");

		expect(yield* logged("app")).toStrictEqual([
			{ level: "Info", message: "Worker ready to take jobs" },
			{ level: "Error", message: "nightly failed: password=<redacted>" },
			{ level: "Error", message: "Job attempt failed" },
		]);
	},
);
