import { DateTime, Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineSchedule } from "#server/defineSchedule.ts";
import { defineQueue } from "#server/definition.ts";
import { database } from "#test/postgres/database.ts";
import { handedOver, releaseHeld } from "#test/postgres/releaseTraits.ts";
import { deletedOutside, enqueuedUntil, running, stoppedAfterwards } from "#test/postgres/traits.ts";
import { scheduled, worker } from "#test/workers.ts";

const Legacy = defineQueue({ name: "legacy", queue: { retryLimit: 0 }, schema: Schema.Struct({ id: Schema.Number }) });
const Current = defineQueue({ name: "current", schema: Legacy.schema });
const OldNightly = defineSchedule({ cron: "17 3 * * *", name: "old-nightly", schedule: { key: "nightly" } });
const retired = { retired: ["legacy", "old-nightly"] };

database.it(
	"retired queues and schedules are removed once the deployment holds the release, while their dead letters stay, and retiring them again is harmless",
	[
		releaseHeld("this deployment"),
		running("previous deploy", [worker(Legacy, { fails: "Rejected" }), scheduled(OldNightly, "succeeds")]),
		enqueuedUntil(Legacy, { id: 42 }, { as: "legacy job", by: "previous deploy" }, "failed"),
		handedOver,
		stoppedAfterwards("previous deploy"),
	],
	function* ({ deadLettered, start, startup, storedQueue, storedSchedules, takeBackRelease }) {
		yield* start("next deploy", [Current], retired);
		yield* outcomes([
			["legacy queue before the release", () => storedQueue("legacy"), expect.objectContaining({ name: "legacy" })],
			["old schedule before the release", () => storedSchedules("old-nightly"), [expect.objectContaining({ name: "old-nightly" })]],
		]);

		yield* takeBackRelease();
		yield* start("the deploy after", [Current], retired);

		yield* outcomes([
			["dead letters", () => deadLettered(Legacy), ["legacy job"]],
			["legacy queue", () => storedQueue("legacy"), "missing"],
			["old schedule", () => storedSchedules("old-nightly"), []],
			["old schedule's queue", () => storedQueue("old-nightly"), "missing"],
			["start of the deploy after", () => startup("the deploy after"), "started"],
		]);
	},
);

const Nightly = defineSchedule({ cron: "17 3 * * *", name: "nightly" });
const Digests = defineQueue({ name: "digests", schema: Schema.Struct({ about: Schema.String }) });

database.it(
	"a schedule runs at its time in UTC, and the job its run enqueues runs too",
	[
		running("app", [scheduled(Nightly, { enqueues: (jobs) => jobs.enqueue(Digests, { about: "yesterday" }) }), worker(Digests, "succeeds")], {
			controller: "none",
		}),
	],
	function* ({ handled, pgBossClockTicks, storedJobCount, storedSchedules, untilFinished }) {
		expect(yield* storedSchedules("nightly")).toMatchObject([{ cron: "17 3 * * *", timezone: "UTC" }]);
		yield* pgBossClockTicks("1 minute");
		expect(yield* storedJobCount("nightly")).toBe(0);

		yield* pgBossClockTicks("1 minute");
		yield* untilFinished(Digests, 1);

		yield* outcomes([
			["digests", () => handled(Digests), [{ about: "yesterday" }]],
			["nightly runs", () => storedJobCount("nightly"), 1],
		]);
	},
	{ clock: DateTime.makeUnsafe("2026-01-01T03:15:30Z") },
);

const Daily = defineSchedule({ cron: "17 3 * * *", name: "nightly", schedule: { key: "daily", startAfter: 86_400 } });

database.it(
	"running a schedule now runs it once at once and leaves its timetable alone, and an unregistered one is refused by name and key",
	[running("app", [scheduled(Daily, "succeeds")])],
	function* ({ answered, ask, handled, runScheduleNow, storedSchedules, untilIdle }) {
		yield* runScheduleNow("app", Daily, "manual run");
		yield* untilIdle("app");

		yield* ask("app", "run an unregistered schedule", (jobs) => jobs.runScheduleNow(Nightly));

		yield* outcomes([
			["answer for the unregistered schedule", () => answered(), 'refused: Schedule nightly with key "" does not exist'],
			["runs", () => handled(Daily), [null]],
			["timetable", () => storedSchedules("nightly"), [{ cron: "17 3 * * *", options: { startAfter: 86_400 } }]],
		]);
	},
);

database.it(
	"a job sent to a queue that no longer exists is refused",
	[running("app", [Legacy]), deletedOutside("legacy")],
	function* ({ answered, ask }) {
		yield* ask("app", "enqueue into the deleted queue", (jobs) => jobs.enqueue(Legacy, { id: 1 }));

		expect(yield* answered()).toBe("enqueue legacy failed with Queue legacy does not exist");
	},
);
