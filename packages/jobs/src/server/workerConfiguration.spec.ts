import { Schema } from "effect";
import { expect } from "vitest";
import { defineSchedule } from "#server/defineSchedule.ts";
import { defineQueue } from "#server/definition.ts";
import { runtime } from "#test/runtime/kit.ts";
import { scheduled, worker } from "#test/workers.ts";

runtime.it(
	"a queue without worker options works batches of ten, bursting when a batch is full, with job metadata",
	[],
	function* ({ start, workerOptions }) {
		yield* start("app", [worker(defineQueue({ name: "default", schema: Schema.Struct({}) }), "succeeds")]);

		expect(yield* workerOptions()).toStrictEqual([
			{ name: "default", options: { batchSize: 10, burstWhenBatchFull: true, includeMetadata: true, notifyPollingIntervalSeconds: 2 } },
		]);
	},
);

const configured = {
	batchSize: 4,
	burstWhenBatchFull: false,
	includeMetadata: false,
	localConcurrency: 3,
	pollingIntervalSeconds: 1,
};

runtime.it("a queue's and a schedule's explicit worker options reach pg-boss with job metadata forced on", [], function* ({ start, workerOptions }) {
	yield* start("app", [
		worker(defineQueue({ name: "orders", schema: Schema.Struct({}), worker: configured }), "succeeds"),
		scheduled(defineSchedule({ cron: "0 * * * *", name: "hourly", worker: configured }), "succeeds"),
	]);

	const options = { ...configured, includeMetadata: true, notifyPollingIntervalSeconds: 1 };
	expect(yield* workerOptions()).toStrictEqual([
		{ name: "orders", options },
		{ name: "hourly", options },
	]);
});
