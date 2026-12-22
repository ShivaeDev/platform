import { DateTime, Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineSchedule } from "#server/defineSchedule.ts";
import { defineQueue } from "#server/definition.ts";
import { database } from "#test/postgres/database.ts";
import { handedOver, releaseHeld } from "#test/postgres/releaseTraits.ts";
import { scheduledOutside } from "#test/postgres/scheduledOutside.ts";
import { enqueuedUntil, running, stoppedAfterwards } from "#test/postgres/traits.ts";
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
	[running("app", [scheduled(Daily, "succeeds")], { schedule: false })],
	function* ({ answered, ask, handled, runScheduleNow, storedSchedules, untilIdle }) {
		yield* runScheduleNow("app", Daily, "manual run");
		yield* untilIdle("app");

		yield* ask("app", "run an unregistered schedule", (jobs) => jobs.runScheduleNow(Nightly));

		yield* outcomes([
			["answer for the unregistered schedule", () => answered(), 'runScheduleNow refused: Schedule nightly with key "" does not exist'],
			["runs", () => handled(Daily), [null]],
			["timetable", () => storedSchedules("nightly"), [{ cron: "17 3 * * *", options: { startAfter: 86_400 } }]],
		]);
	},
);

const Reports = defineSchedule({ cron: "18 3 * * *", name: "nightly", schedule: { key: "reports" } });

database.it(
	"unscheduling removes only that key's registration, and an unregistered one is refused by name and key",
	[running("app", [scheduled(Nightly, "succeeds")], { schedule: false }), scheduledOutside(Reports)],
	function* ({ answered, ask, storedSchedules }) {
		yield* ask("app", "unschedule the reports", (jobs) => jobs.unschedule(Reports));
		expect(yield* storedSchedules("nightly")).toMatchObject([{ cron: Nightly.cron }]);

		yield* ask("app", "unschedule the reports again", (jobs) => jobs.unschedule(Reports));
		expect(yield* answered()).toBe('unschedule refused: Schedule nightly with key "reports" does not exist');

		yield* ask("app", "unschedule the nightly run", (jobs) => jobs.unschedule(Nightly));
		expect(yield* storedSchedules("nightly")).toStrictEqual([]);
	},
);

database.it(
	"deleting a queue removes it and stops its worker while other queues stay, and a missing or still needed queue is refused, as is a job sent to a deleted one",
	[running("app", [worker(Legacy, "succeeds"), worker(Current, "succeeds")])],
	function* ({ answered, ask, storedQueue, workingQueues }) {
		yield* ask("app", "delete a dead-letter queue in use", (jobs) => jobs.deleteQueue({ name: "legacy-dlq" }));
		expect(yield* answered()).toBe(
			"deleteQueue legacy-dlq failed with Queue legacy-dlq was not deleted: queue legacy uses it as its dead letter queue",
		);

		yield* ask("app", "delete the legacy queue", (jobs) => jobs.deleteQueue(Legacy));
		yield* outcomes([
			["current queue", () => storedQueue("current"), expect.objectContaining({ name: "current" })],
			["legacy queue", () => storedQueue("legacy"), "missing"],
			["working queues", () => workingQueues("app"), ["current"]],
		]);

		yield* ask("app", "delete the legacy queue again", (jobs) => jobs.deleteQueue(Legacy));
		expect(yield* answered()).toBe("deleteQueue refused: Queue legacy does not exist");

		yield* ask("app", "enqueue into the deleted queue", (jobs) => jobs.enqueue(Legacy, { id: 1 }));
		expect(yield* answered()).toBe("enqueue legacy failed with Queue legacy does not exist");
	},
);
