import { Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineSchedule } from "#server/defineSchedule.ts";
import { defineQueue } from "#server/definition.ts";
import { database } from "#test/postgres/database.ts";
import { storedTogether } from "#test/postgres/traits.ts";
import { scheduled, worker, workerBy } from "#test/workers.ts";

const Orders = defineQueue({ name: "orders", schema: Schema.Struct({}), worker: { perJobResults: true, transactional: true } });
const Nightly = defineSchedule({ cron: "17 3 * * *", name: "nightly", worker: { transactional: true } });

database.it(
	"a queue or schedule worker that asks pg-boss to settle its jobs is refused at startup, naming the modes",
	[],
	function* ({ start, startup }) {
		yield* start("queue", [worker(Orders, "succeeds")]);
		yield* start("schedule", [scheduled(Nightly, "succeeds")]);

		yield* outcomes([
			[
				"queue worker",
				() => startup("queue"),
				"register orders failed with Unsupported worker callback modes: perJobResults, transactional. Omit these options or set them to false.",
			],
			[
				"schedule worker",
				() => startup("schedule"),
				"register nightly failed with Unsupported worker callback modes: transactional. Omit these options or set them to false.",
			],
		]);
	},
);

const Declined = defineQueue({
	name: "declined-modes",
	queue: { retryLimit: 0 },
	schema: Schema.Struct({ id: Schema.Number }),
	worker: { perJobResults: false, transactional: false },
});

database.it(
	"a worker that sets those modes to false settles its successful and failed jobs independently",
	[
		storedTogether(Declined, [
			{ as: "success", data: { id: 1 } },
			{ as: "failure", data: { id: 2 } },
		]),
	],
	function* ({ start, storedStates, untilSettled }) {
		yield* start("app", [workerBy(Declined, ({ id }) => (id === 2 ? { fails: "Rejected" } : "succeeds"))]);
		yield* untilSettled(Declined, 2);

		expect(yield* storedStates(Declined.name)).toStrictEqual({ failure: "failed", success: "completed" });
	},
);
