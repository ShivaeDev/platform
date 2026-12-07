import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineSchedule } from "#server/defineSchedule.ts";
import { database } from "#test/postgres/database.ts";
import { scheduled } from "#test/workers.ts";

const Nightly = defineSchedule({ cron: "17 3 * * *", name: "nightly" });

database.it(
	"a runtime that runs a schedule stores its cron in UTC with default retries and a dead-letter queue",
	[],
	function* ({ start, storedQueue, storedSchedules }) {
		expect(yield* storedSchedules("nightly")).toStrictEqual([]);

		yield* start("app", [scheduled(Nightly, "succeeds")]);

		yield* outcomes([
			["stored dead-letter queue", () => storedQueue("nightly-dlq"), expect.objectContaining({ name: "nightly-dlq" })],
			["stored queue", () => storedQueue("nightly"), expect.objectContaining({ deadLetter: "nightly-dlq", retryBackoff: true, retryLimit: 3 })],
			[
				"stored schedule",
				() => storedSchedules("nightly"),
				[{ cron: "17 3 * * *", name: "nightly", options: expect.objectContaining({ tz: "UTC" }), timezone: "UTC" }],
			],
		]);
	},
);

const EveryFiveSeconds = defineSchedule({ cron: "*/5 * * * * *", name: "every-five-seconds", schedule: { precision: "second" } });
const FiveSecondsByTheMinute = defineSchedule({ cron: "*/5 * * * * *", name: "five-seconds-by-the-minute" });

database.it(
	"a schedule with second precision sends a job for every second its cron expression names, and without it at most one a minute",
	[],
	function* ({ pgBossClockTicks, start, storedJobCount, storedSchedules }) {
		yield* start("app", [scheduled(EveryFiveSeconds, "succeeds"), scheduled(FiveSecondsByTheMinute, "succeeds")], { controller: "none" });

		yield* pgBossClockTicks("70 seconds");

		yield* outcomes([
			[
				"stored schedule",
				() => storedSchedules("every-five-seconds"),
				[expect.objectContaining({ options: expect.objectContaining({ precision: "second" }) })],
			],
			["every-five-seconds jobs", () => storedJobCount("every-five-seconds"), 14],
			["five-seconds-by-the-minute jobs", () => storedJobCount("five-seconds-by-the-minute"), 1],
		]);
	},
);
