import { DateTime, Effect, Schema } from "effect";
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
const Unlisted = defineQueue({ name: "unlisted", schema: Legacy.schema });
const OldNightly = defineSchedule({ cron: "17 3 * * *", name: "old-nightly" });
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

database.it(
	"a schedule whose time passed several times while no process was running runs once when the app is back",
	[running("app", [scheduled(Nightly, "succeeds")], { controller: "none" }), stoppedAfterwards("app")],
	function* ({ handled, start, timePasses, untilFinished }) {
		yield* timePasses("3 days");
		expect(yield* handled(Nightly)).toStrictEqual([]);

		yield* start("app", [scheduled(Nightly, "succeeds")], { controller: "none" });
		yield* untilFinished(Nightly, 1);

		expect(yield* handled(Nightly)).toStrictEqual([null]);
	},
	// The database stamps a new schedule with the real time, and only what it missed since then counts.
	{ clock: DateTime.makeUnsafe("2099-01-01T12:00:00Z") },
);

const Weekly = defineSchedule({ cron: "17 3 * * 1", name: "weekly" });

database.it(
	"running a schedule now runs it once at once and leaves its timetable alone, and an unregistered one is refused by name",
	[running("app", [scheduled(Weekly, "succeeds")])],
	function* ({ answered, ask, handled, runScheduleNow, storedSchedules, untilIdle }) {
		yield* runScheduleNow("app", Weekly, "manual run");
		yield* untilIdle("app");

		yield* ask("app", "run an unregistered schedule", (jobs) => jobs.runScheduleNow(Nightly));

		yield* outcomes([
			["answer for the unregistered schedule", () => answered(), "refused: Schedule nightly does not exist"],
			["runs", () => handled(Weekly), [null]],
			["timetable", () => storedSchedules("weekly"), [expect.objectContaining({ cron: "17 3 * * 1" })]],
		]);
	},
);

database.it(
	"a job is refused with the name of its queue and the list to add it to when that list misses it or an operator deleted the queue",
	[running("app", [Legacy]), deletedOutside("legacy")],
	function* ({ answered, ask }) {
		for (const queue of [Legacy, Unlisted]) {
			yield* ask("app", `enqueue into ${queue.name}`, (jobs) => jobs.enqueue(queue, { id: 1 }).pipe(Effect.mapError(({ message }) => message)));

			expect(yield* answered()).toBe(
				`Queue ${queue.name} does not exist, so the job was not stored. Add ${queue.name} to the list of jobs in jobModule, or in the layer of its service.`,
			);
		}
	},
);
