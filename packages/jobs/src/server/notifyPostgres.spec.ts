import { Schema } from "effect";
import { expect } from "vitest";
import { defineQueue } from "#server/definition.ts";
import { database } from "#test/postgres/database.ts";
import { enqueued, running, storedTogether, waiting } from "#test/postgres/traits.ts";
import { worker } from "#test/workers.ts";

const Reports = defineQueue({ name: "reports", schema: Schema.Struct({ id: Schema.NumberFromString }) });

database.it(
	"a job one process sends starts in another's idle worker before its next poll, also on a queue from before jobs started at once",
	[storedTogether(Reports, [{ as: "job 1", data: { id: "1" } }]), running("web", [Reports]), running("worker", [worker(Reports, "succeeds")])],
	function* ({ attempts, enqueue, untilFinished }) {
		yield* untilFinished(Reports, 1);
		expect(yield* attempts(Reports)).toStrictEqual(["job 1"]);

		yield* enqueue("web", Reports, { id: 42 }, { as: "job 42" });

		yield* untilFinished(Reports, 2);
		expect(yield* attempts(Reports)).toStrictEqual(["job 1", "job 42"]);
	},
);

database.it(
	"counts report a running job as active and the same job as done once it completes",
	[running("app", [worker(Reports, { waitsFor: "release" })]), enqueued(Reports, { id: 42 }, { as: "job 42" }), waiting("release")],
	function* ({ answered, ask, open, untilJob }) {
		yield* ask("app", "count reports", (jobs) => jobs.counts(Reports));
		expect(yield* answered()).toStrictEqual({ activeCount: 1, failedCount: 0, queuedCount: 0, totalCount: 1 });

		yield* open("release");
		yield* untilJob("job 42", "completed");

		yield* ask("app", "count reports", (jobs) => jobs.counts(Reports));
		expect(yield* answered()).toStrictEqual({ activeCount: 0, failedCount: 0, queuedCount: 0, totalCount: 1 });
	},
);
