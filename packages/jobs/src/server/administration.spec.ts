import { DateTime, Effect, Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineSchedule } from "#server/defineSchedule.ts";
import { defineQueue } from "#server/definition.ts";
import { enqueued, jobsStory, reached, releaseHeld, running, stopped } from "#test/jobsStory.ts";

const Legacy = defineQueue({ name: "legacy", queue: { retryLimit: 0 }, schema: Schema.Struct({ id: Schema.Number }) });
const Current = defineQueue({ name: "current", schema: Legacy.schema });
const OldNightly = defineSchedule({ cron: "17 3 * * *", name: "old-nightly" });
const retired = { retired: ["legacy", "old-nightly"] };

jobsStory.it(
	"retired queues and schedules are removed once the deployment holds the release, while their dead letters stay, and retiring them again is harmless",
	[
		releaseHeld("this deployment"),
		running("previous deploy", [Legacy.handle(() => Effect.fail("Rejected")), OldNightly.run(Effect.void)]),
		enqueued(Legacy, { id: 42 }, { as: "legacy job", by: "previous deploy" }),
		reached("legacy job", "failed"),
	],
	function* ({ deadLettered, release, start, stop, storedQueue, storedSchedules }) {
		yield* release(false);
		yield* stop("previous deploy");
		yield* start("next deploy", [Current], retired);
		yield* outcomes([
			["legacy queue before the release", () => storedQueue("legacy"), { name: "legacy" }],
			["old schedule before the release", () => storedSchedules("old-nightly"), [{ name: "old-nightly" }]],
		]);

		yield* release(true);
		expect(yield* start("the deploy after", [Current], retired)).toBe("started");

		yield* outcomes([
			["dead letters", () => deadLettered(Legacy), ["copy of legacy job"]],
			["legacy queue", () => storedQueue("legacy"), "missing"],
			["old schedule", () => storedSchedules("old-nightly"), []],
			["old schedule's queue", () => storedQueue("old-nightly"), "missing"],
		]);
	},
);

const Nightly = defineSchedule({ cron: "17 3 * * *", name: "nightly" });
const Digests = defineQueue({ name: "digests", schema: Schema.Struct({ about: Schema.String }) });

jobsStory.it(
	"a schedule runs at its time in UTC, and the job its run enqueues runs too",
	[running("app", [Nightly.run(Digests.enqueue({ about: "yesterday" })), Digests.handle(Effect.succeed)])],
	function* ({ handled, pgBossClockTicks, stored, storedSchedules, untilAttempts }) {
		expect(yield* storedSchedules("nightly")).toMatchObject([{ cron: "17 3 * * *", timezone: "UTC" }]);
		yield* pgBossClockTicks("1 minute");
		expect(yield* stored("nightly")).toStrictEqual([]);

		yield* pgBossClockTicks("1 minute");
		yield* untilAttempts(Digests, 1, "ended");

		yield* outcomes([
			["digests", () => handled(Digests), [{ about: "yesterday" }]],
			["nightly runs", () => stored("nightly"), [{ data: null }]],
		]);
	},
	{ clock: DateTime.makeUnsafe("2026-01-01T03:15:30Z") },
);

const nightlyRuns = [Nightly.run(Effect.succeed("ran"))];

jobsStory.it(
	"a schedule whose time passed several times while no process was running runs once when the app is back",
	[running("app", nightlyRuns), stopped("app")],
	function* ({ handled, start, timePasses, untilAttempts }) {
		yield* timePasses("3 days");
		yield* start("app", nightlyRuns);
		yield* untilAttempts(Nightly, 1, "ended");

		expect(yield* handled(Nightly)).toStrictEqual(["ran"]);
	},
	// The database stamps a new schedule with the real time, and only what it missed since then counts.
	{ clock: DateTime.makeUnsafe("2099-01-01T12:00:00Z") },
);

const Weekly = defineSchedule({ cron: "17 3 * * 1", name: "weekly" });

jobsStory.it(
	"running a schedule now runs it once at once and leaves its timetable alone, and one that no worker has registered yet is refused by name",
	[running("app", [Weekly.run(Effect.void), Nightly])],
	function* ({ asks, attempts, runScheduleNow, storedSchedules, untilJob }) {
		yield* runScheduleNow("app", Weekly, "manual run");
		yield* untilJob("manual run", "completed");

		yield* outcomes([
			["run of a schedule without a worker", () => asks("app", Nightly.runNow), "Schedule nightly does not exist"],
			["runs", () => attempts(Weekly), ["manual run"]],
			["timetable", () => storedSchedules("weekly"), [{ cron: "17 3 * * 1" }]],
		]);
	},
);
