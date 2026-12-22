import { Schema } from "effect";
import { expect } from "vitest";
import { defineQueue } from "#server/definition.ts";
import { database } from "#test/postgres/database.ts";
import { enqueued, running } from "#test/postgres/traits.ts";
import { worker } from "#test/workers.ts";

const Revisions = defineQueue({
	id: ["tenant", "revision"],
	key: ["tenant"],
	name: "revisions",
	queue: { policy: "singleton" },
	schema: Schema.Struct({ note: Schema.String, revision: Schema.NumberFromString, tenant: Schema.String }),
});
const first = { note: "original", revision: 42, tenant: "alice" };
const Copies = defineQueue({
	id: ["tenant", "revision"],
	name: "revision-copies",
	schema: Schema.Struct({ note: Schema.String, revision: Schema.NumberFromString, tenant: Schema.String }),
});

database.it(
	"the same id parts reject a second enqueue even when other payload fields change, and the worker receives the original once",
	[running("app", [Revisions]), enqueued(Revisions, first, { as: "original", underSpan: "original send" })],
	function* ({ answered, enqueue, handled, start, untilIdle }) {
		yield* enqueue("app", Revisions, { ...first, note: "changed" }, { as: "duplicate", underSpan: "duplicate send" });

		expect(yield* answered()).toBe("nothing");
		yield* start("worker", [worker(Revisions, "succeeds")]);
		yield* untilIdle("worker");

		expect(yield* handled(Revisions)).toStrictEqual([first]);
	},
);

database.it(
	"another revision, or the same revision in another queue, is a job of its own",
	[running("app", [Revisions, Copies]), enqueued(Revisions, first, { as: "original" })],
	function* ({ answered, enqueue }) {
		yield* enqueue("app", Revisions, { ...first, revision: 43 }, { as: "next revision" });
		expect(yield* answered()).toBe("next revision");

		yield* enqueue("app", Copies, first, { as: "copy" });
		expect(yield* answered()).toBe("copy");
	},
);

database.it(
	"the enqueue answer for alice's revision 42 carries the job id 5bdc4db6-9e8c-8736-b796-7f1526a0fc6f, the same in every release",
	[running("app", [Revisions])],
	function* ({ enqueue, jobId }) {
		yield* enqueue("app", Revisions, first, { as: "original" });

		expect(yield* jobId("original")).toBe("5bdc4db6-9e8c-8736-b796-7f1526a0fc6f");
	},
);
