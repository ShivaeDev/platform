import { Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { database } from "#test/postgres/database.ts";
import { deferred, enqueued, running } from "#test/postgres/traits.ts";
import { worker } from "#test/workers.ts";

const Stately = defineQueue({
	name: "stately",
	queue: { policy: "stately", retryLimit: 0 },
	schema: Schema.Struct({ value: Schema.Number }),
	worker: { batchSize: 1, localConcurrency: 2 },
});

database.it(
	"two stately jobs for one account both wait until tomorrow, then run one at a time and both complete without spending a retry",
	[
		running("app", [worker(Stately, { defers: "Quota", until: "tomorrow" }, { waitsFor: "resumed" })]),
		enqueued(Stately, { value: 1 }, { as: "first", singletonKey: "account" }),
		deferred(Stately, 1),
	],
	function* ({
		attemptCounts,
		deadLettered,
		enqueue,
		loggedClientErrors,
		open,
		storedJobs,
		storedStateCounts,
		timePasses,
		untilDeferred,
		untilSettled,
		untilWaiting,
	}) {
		yield* enqueue("app", Stately, { value: 2 }, { as: "second", singletonKey: "account" });
		yield* untilDeferred("app", Stately, 2);

		yield* timePasses("1 day");
		yield* untilWaiting("resumed");

		expect(yield* storedStateCounts("stately")).toStrictEqual({ active: 1, retry: 1 });

		yield* open("resumed");
		yield* untilSettled(Stately, 2);

		yield* outcomes([
			["attempts", () => attemptCounts(Stately), { first: 2, second: 2 }],
			["dead-lettered", () => deadLettered(Stately), []],
			["logged client errors", () => loggedClientErrors(), []],
			[
				"stored jobs",
				() => storedJobs("stately"),
				expect.arrayContaining([
					expect.objectContaining({ job: "first", retryCount: 0, state: "completed" }),
					expect.objectContaining({ job: "second", retryCount: 0, state: "completed" }),
				]),
			],
		]);
	},
);
