import { Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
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
	worker: { pollingIntervalSeconds: 0.5 },
});
const first = { note: "original", revision: 42, tenant: "alice" };
const Copies = defineQueue({
	id: ["tenant", "revision"],
	name: "revision-copies",
	schema: Schema.Struct({ note: Schema.String, revision: Schema.NumberFromString, tenant: Schema.String }),
});
const Announcements = defineQueue({ id: [], name: "announcements", schema: Schema.Struct({ text: Schema.String }) });

database.it(
	"the same id parts reject a second enqueue even when other payload fields change, and the worker receives the original once",
	[running("app", [Revisions]), enqueued(Revisions, first, { as: "original", underSpan: "original send" })],
	function* ({ answered, enqueue, handled, start, untilIdle, pollNow }) {
		yield* enqueue("app", Revisions, { ...first, note: "changed" }, { as: "duplicate", underSpan: "duplicate send" });
		yield* pollNow("app", Revisions);

		expect(yield* answered()).toBe("nothing");
		yield* start("worker", [worker(Revisions, "succeeds")]);
		yield* untilIdle("worker");

		expect(yield* handled(Revisions)).toStrictEqual([first]);
	},
);

database.it(
	"different id parts enqueue separate revisions that share the tenant's singleton key",
	[running("app", [Revisions]), enqueued(Revisions, first, { as: "original" })],
	function* ({ answered, enqueue, job }) {
		yield* enqueue("app", Revisions, { ...first, revision: 43 }, { as: "next revision" });

		yield* outcomes([
			["enqueue answer", () => answered(), "next revision"],
			["original", () => job("original"), expect.objectContaining({ singletonKey: '[["tenant","string","alice"]]' })],
			["next revision", () => job("next revision"), expect.objectContaining({ singletonKey: '[["tenant","string","alice"]]' })],
		]);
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

database.it(
	"the same id parts in the revision-copies queue enqueue a separate job with its own id",
	[running("app", [Revisions, Copies]), enqueued(Revisions, first, { as: "original" })],
	function* ({ answered, enqueue, jobId }) {
		const original = yield* jobId("original");

		yield* enqueue("app", Copies, first, { as: "copy" });

		yield* outcomes([
			["enqueue answer", () => answered(), "copy"],
			["copy id", () => jobId("copy"), expect.not.stringMatching(new RegExp(`^${original}$`, "u"))],
		]);
	},
);

database.it(
	"a queue with no id parts gives every payload one identity, so a second announcement is not enqueued",
	[running("app", [Announcements]), enqueued(Announcements, { text: "first" }, { as: "first announcement" })],
	function* ({ answered, enqueue }) {
		yield* enqueue("app", Announcements, { text: "second" }, { as: "second announcement" });

		expect(yield* answered()).toBe("nothing");
	},
);
