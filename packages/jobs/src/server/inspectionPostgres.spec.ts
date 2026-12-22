import { Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { database } from "#test/postgres/database.ts";
import { enqueued, running, waiting } from "#test/postgres/traits.ts";
import { worker } from "#test/workers.ts";

const Reports = defineQueue({
	name: "reports",
	queue: { expireInSeconds: 45, retentionSeconds: 7200 },
	schema: Schema.Struct({ id: Schema.NumberFromString }),
});
const Emails = defineQueue({ name: "emails", schema: Reports.schema });

database.it(
	"inspection in a schema of the app's own reads the requested queue's decoded stored jobs, state and expiry",
	[
		running("producer", [Reports, Emails], { controller: "none", schema: "custom_jobs" }),
		enqueued(Emails, { id: 9 }, { as: "email", by: "producer" }),
	],
	function* ({ enqueue, inspectJobs }) {
		expect(yield* inspectJobs("producer", Reports)).toStrictEqual([]);

		yield* enqueue("producer", Reports, { id: 42 }, { as: "report", startAfter: 3600 });

		expect(yield* inspectJobs("producer", Reports)).toStrictEqual([
			{ data: { id: 42 }, expireInSeconds: 45, job: "report", retentionSeconds: 7200, state: "created" },
		]);
	},
);

database.it(
	"inspection in a schema of the app's own signals a deferral another client committed and reads its reason, requested time and stored retry",
	[
		running("producer", [Reports], { controller: "none", schema: "custom_jobs" }),
		running("worker", [worker(Reports, { afterwards: { defers: "Quota", until: "tomorrow" }, waitsFor: "quota" })], { schema: "custom_jobs" }),
		enqueued(Reports, { id: 42 }, { as: "report", by: "producer" }),
		waiting("quota"),
	],
	function* ({ deferrals, inspectionChanged, inspectJobs, open, untilInspectionChanges, watchInspection }) {
		yield* watchInspection("producer", Reports);
		expect(yield* inspectionChanged("producer")).toBe(false);

		yield* open("quota");
		yield* untilInspectionChanges("producer");

		yield* outcomes([
			["deferral", () => deferrals("producer", Reports), [{ at: "the time the worker asked for", reason: "Quota" }]],
			[
				"stored retry",
				() => inspectJobs("producer", Reports),
				[expect.objectContaining({ data: { id: 42 }, expireInSeconds: 45, job: "report", state: "retry" })],
			],
		]);
	},
);

database.it(
	"a queue inspection signal ignores another queue's committed change",
	[running("reports observer", [Reports], { controller: "none" }), running("all observer", [Emails], { controller: "none" })],
	function* ({ enqueue, inspectionChanged, untilInspectionChanges, watchInspection }) {
		yield* watchInspection("reports observer", Reports);
		yield* watchInspection("all observer");

		yield* enqueue("all observer", Emails, { id: 7 }, { as: "email" });
		yield* untilInspectionChanges("all observer");

		expect(yield* inspectionChanged("reports observer")).toBe(false);
	},
);
