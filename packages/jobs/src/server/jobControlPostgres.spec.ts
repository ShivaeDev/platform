import { Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { database } from "#test/postgres/database.ts";
import { enqueued, reached, running } from "#test/postgres/traits.ts";
import { worker } from "#test/workers.ts";

const Orders = defineQueue({
	name: "control",
	queue: { retryBackoff: false, retryDelay: 3600, retryLimit: 1 },
	schema: Schema.Struct({ id: Schema.NumberFromString }),
});

const failedAndRetrying = [
	running("app", [worker(Orders, { fails: "Try again" }, "succeeds")]),
	enqueued(Orders, { id: 1 }, { as: "failed order", retryLimit: 0 }),
	reached("failed order", "failed"),
	enqueued(Orders, { id: 2 }, { as: "retrying order" }),
	reached("retrying order", "retry"),
];

database.it("counts report a failed job as failed and one waiting to retry as queued", failedAndRetrying, function* ({ answered, ask }) {
	yield* ask("app", "count control jobs", (jobs) => jobs.counts(Orders));

	expect(yield* answered()).toStrictEqual({ activeCount: 0, failedCount: 1, queuedCount: 1, totalCount: 2 });
});

database.it(
	"retrying a failed job or one waiting to retry runs it again under its original id until it completes",
	failedAndRetrying,
	function* ({ attempts, job, retry, untilJob }) {
		for (const as of ["failed order", "retrying order"]) {
			yield* retry("app", as);
			yield* untilJob(as, "completed");
		}

		yield* outcomes([
			["attempts", () => attempts(Orders), ["failed order", "retrying order", "failed order", "retrying order"]],
			["failed order", () => job("failed order"), expect.objectContaining({ data: { id: 1 }, job: "failed order", state: "completed" })],
			["retrying order", () => job("retrying order"), expect.objectContaining({ data: { id: 2 }, job: "retrying order", state: "completed" })],
		]);
	},
);

database.it(
	"enqueueing again under the id of a failed job or one waiting to retry answers nothing",
	failedAndRetrying,
	function* ({ answered, enqueue }) {
		yield* enqueue("app", Orders, { id: 1 }, { as: "failed duplicate", sameIdAs: "failed order" });
		expect(yield* answered()).toBe("nothing");

		yield* enqueue("app", Orders, { id: 2 }, { as: "retrying duplicate", sameIdAs: "retrying order" });
		expect(yield* answered()).toBe("nothing");
	},
);
