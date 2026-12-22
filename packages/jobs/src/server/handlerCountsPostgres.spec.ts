import { Schema } from "effect";
import { expect } from "vitest";
import { defineQueue } from "#server/definition.ts";
import { database } from "#test/postgres/database.ts";
import { enqueued, running } from "#test/postgres/traits.ts";
import { worker } from "#test/workers.ts";

const Backoff = defineQueue({
	name: "backoff-counts",
	queue: { retryLimit: 2 },
	schema: Schema.Struct({}),
});

const backoffWorker = worker(
	Backoff,
	{ defers: "Quota", until: "tomorrow" },
	{ fails: "Temporary failure" },
	{ defers: "Quota", until: "tomorrow" },
	{ fails: "Again" },
	"succeeds",
);

database.it(
	"handlers see independent retry and deferral counts across failures, deferrals and a worker restart",
	[running("app", [backoffWorker], { controller: "test retries" }), enqueued(Backoff, {}, { as: "backoff" })],
	function* ({ handlerCounts, start, stop, timePasses, untilDeferred, untilIdle }) {
		yield* untilDeferred("app", Backoff, 1);
		yield* untilIdle("app");
		yield* stop("app");
		yield* start("app", [backoffWorker], { controller: "test retries" });
		yield* timePasses("1 day");
		yield* untilIdle("app");
		yield* timePasses("1 day");
		yield* untilIdle("app");

		expect(yield* handlerCounts(Backoff)).toStrictEqual([
			{ deferralCount: 0, retryCount: 0 },
			{ deferralCount: 1, retryCount: 0 },
			{ deferralCount: 1, retryCount: 1 },
			{ deferralCount: 2, retryCount: 1 },
			{ deferralCount: 2, retryCount: 2 },
		]);
	},
);
