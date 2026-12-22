import { Effect, Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineSchedule } from "#server/defineSchedule.ts";
import { defineQueue } from "#server/definition.ts";
import { database } from "#test/postgres/database.ts";
import { scheduledOutside } from "#test/postgres/scheduledOutside.ts";
import { enqueued, running } from "#test/postgres/traits.ts";
import { scheduled } from "#test/workers.ts";

const Nightly = defineSchedule({ cron: "17 3 * * *", name: "nightly" });
const Keyed = defineSchedule({ cron: "18 3 * * *", name: "nightly", schedule: { key: "reports" } });
const First = defineQueue({ name: "first", schema: Schema.Struct({}) });
const Second = defineQueue({ name: "second", schema: Schema.Struct({}) });

database.it(
	"unscheduling a keyed or a default schedule removes only that registration",
	[running("app", [scheduled(Nightly, "succeeds")], { schedule: false, supervise: false }), scheduledOutside(Keyed)],
	function* ({ ask, storedSchedules }) {
		const before = yield* storedSchedules(Nightly.name);
		expect(before.map(({ cron }) => cron).sort()).toStrictEqual([Nightly.cron, Keyed.cron]);

		yield* ask("app", "unschedule the keyed schedule", (jobs) => jobs.unschedule(Keyed));
		expect(yield* storedSchedules(Nightly.name)).toMatchObject([{ cron: Nightly.cron }]);

		yield* ask("app", "unschedule the default schedule", (jobs) => jobs.unschedule(Nightly));
		expect(yield* storedSchedules(Nightly.name)).toStrictEqual([]);
	},
);

database.it(
	"deleting a queue removes it and its local worker while preserving other queues",
	[running("app", [First.handle(() => Effect.void), Second], { supervise: false })],
	function* ({ ask, storedQueue, workingQueues }) {
		yield* outcomes([
			["queue before deletion", () => storedQueue(First.name), { name: First.name }],
			["local workers before deletion", () => workingQueues("app"), [First.name]],
		]);

		yield* ask("app", "delete first", (jobs) => jobs.deleteQueue(First));

		yield* outcomes([
			["deleted queue", () => storedQueue(First.name), "missing"],
			["remaining queue", () => storedQueue(Second.name), { name: Second.name }],
			["local workers", () => workingQueues("app"), []],
		]);
	},
);

database.it(
	"refreshing one queue's statistics or all of them makes health report their ready jobs",
	[running("app", [First, Second], { supervise: false }), enqueued(First, {}, { as: "first job" }), enqueued(Second, {}, { as: "second job" })],
	function* ({ answered, ask }) {
		yield* ask("app", "read health before refreshing", (jobs) => jobs.health());
		expect(yield* answered()).toMatchObject({ jobs: [{ readyCount: 0 }, { readyCount: 0 }] });

		yield* ask("app", "refresh the first queue's statistics", (jobs) => jobs.refreshQueueStats(First));
		yield* ask("app", "read health", (jobs) => jobs.health());
		expect(yield* answered()).toMatchObject({ jobs: [{ readyCount: 1 }, { readyCount: 0 }] });

		yield* ask("app", "refresh every queue's statistics", (jobs) => jobs.refreshQueueStats());
		yield* ask("app", "read health", (jobs) => jobs.health());
		expect(yield* answered()).toMatchObject({ jobs: [{ readyCount: 1 }, { readyCount: 1 }] });
	},
);

database.it("deleting a missing queue fails with a not-found reason", [running("app")], function* ({ answered, ask }) {
	yield* ask("app", "delete a missing queue", (jobs) => jobs.deleteQueue(First));

	expect(yield* answered()).toBe("deleteQueue refused: Queue first does not exist");
});

database.it("a refused queue deletion retains its engine failure and operation", [running("app", [First])], function* ({ answered, ask }) {
	yield* ask("app", "delete a dead-letter queue still in use", (jobs) => jobs.deleteQueue({ name: "first-dlq" }));

	expect(yield* answered()).toBe("deleteQueue first-dlq failed with Queue first-dlq was not deleted: queue first uses it as its dead letter queue");
});

database.it(
	"unscheduling a missing registration fails with a not-found reason that names its key",
	[running("app", [defineQueue({ name: Nightly.name, schema: Schema.Struct({}) })])],
	function* ({ answered, ask }) {
		yield* ask("app", "unschedule a missing registration", (jobs) => jobs.unschedule(Keyed));

		expect(yield* answered()).toBe('unschedule refused: Schedule nightly with key "reports" does not exist');
	},
);
