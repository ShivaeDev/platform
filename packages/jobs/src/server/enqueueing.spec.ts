import { Effect, Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { enqueued, jobsStory, reached, running, storedTogether } from "#test/jobsStory.ts";

const Reports = defineQueue({
	name: "reports",
	queue: { retryLimit: 0 },
	schema: Schema.Struct({ id: Schema.NumberFromString.check(Schema.isFinite()) }),
});

jobsStory.it(
	"a payload reaches the worker as it was sent, and one that cannot be encoded is refused and never stored",
	[running("app", [Reports.handle(Effect.succeed)])],
	function* ({ enqueue, handled, stored, untilJob }) {
		expect(yield* enqueue("app", Reports, { id: Number.NaN }, { as: "endless report" })).toBe(
			'The payload for queue reports does not fit its Schema: Expected a finite number\n  at ["id"]',
		);
		yield* enqueue("app", Reports, { id: 42 }, { as: "report 42" });
		yield* untilJob("report 42", "completed");

		yield* outcomes([
			["handled payloads", () => handled(Reports), [{ id: 42 }]],
			["stored jobs", () => stored("reports"), [{ job: "report 42" }]],
		]);
	},
);

jobsStory.it(
	"a job one process sends starts in another's idle worker before its next poll, also on a queue from before jobs started at once",
	[
		storedTogether(Reports, [{ as: "report 1", data: { id: "1" } }]),
		running("web", [Reports]),
		running("worker", [Reports.handle(() => Effect.void)]),
	],
	function* ({ attempts, enqueue, untilAttempts }) {
		yield* untilAttempts(Reports, 1, "ended");
		yield* enqueue("web", Reports, { id: 42 }, { as: "report 42" });
		yield* untilAttempts(Reports, 2, "ended");

		expect(yield* attempts(Reports)).toStrictEqual(["report 1", "report 42"]);
	},
);

jobsStory.it(
	"a job enqueued inside a SQL transaction exists only if the transaction commits",
	[running("app", [Reports])],
	function* ({ enqueue, inTransaction, stored }) {
		const undone = enqueue("app", Reports, { id: 41 }, { as: "undone report" });
		expect(yield* Effect.flip(inTransaction(Effect.flatMap(undone, Effect.fail)))).toBe("undone report");

		const saved = enqueue("app", Reports, { id: 42 }, { as: "report 42" });
		const beforeCommit = yield* inTransaction(Effect.andThen(saved, stored("reports")));
		yield* outcomes([
			["stored before the commit", beforeCommit, []],
			["stored after it", () => stored("reports"), [{ job: "report 42", state: "created" }]],
		]);
	},
);

const Syncs = defineQueue({ key: ["account"], name: "syncs", queue: { policy: "stately" }, schema: Schema.Struct({ account: Schema.String }) });

jobsStory.it(
	"alice's waiting sync, which stands in for the one that her unsaved change asks for, starts only once the change is saved",
	[running("web", [Syncs]), enqueued(Syncs, { account: "alice" }, { as: "alice's waiting sync", by: "web" })],
	function* ({ attempts, enqueue, inBackground, inTransaction, open, start, untilJob, untilWaiting, waitAt }) {
		const change = enqueue("web", Syncs, { account: "alice" }, { as: "alice's second sync" });
		const saving = yield* inBackground(inTransaction(Effect.andThen(change, waitAt("the commit"))));
		yield* untilWaiting("the commit");
		yield* start("worker", [Syncs.handle(() => Effect.void)]);
		yield* enqueue("web", Syncs, { account: "bob" }, { as: "bob's sync" });
		yield* untilJob("bob's sync", "completed");
		expect(yield* attempts(Syncs)).toStrictEqual(["bob's sync"]);

		yield* open("the commit");
		yield* saving.ends();
		yield* untilJob("alice's waiting sync", "completed");
		expect(yield* attempts(Syncs)).toStrictEqual(["bob's sync", "alice's waiting sync"]);
	},
);

const Revisions = defineQueue({
	id: ["tenant", "revision"],
	name: "revisions",
	queue: { retryBackoff: false, retryDelay: 3600, retryLimit: 1 },
	schema: Schema.Struct({ note: Schema.String, revision: Schema.NumberFromString, tenant: Schema.String }),
});
const alice = { note: "original", revision: 42, tenant: "alice" };

jobsStory.it(
	"a job sent twice under one identity is stored once, also while the first waits to retry or has failed, and its id is the same in every release",
	[
		running("app", [Revisions.handle(() => Effect.fail("Unavailable"))]),
		enqueued(Revisions, alice, { as: "revision 42" }),
		reached("revision 42", "retry"),
	],
	function* ({ enqueue, jobId, stored, timePasses, untilJob }) {
		expect(yield* enqueue("app", Revisions, { ...alice, note: "changed" }, { as: "sent while waiting" })).toBe("nothing");

		yield* timePasses("1 hour");
		yield* untilJob("revision 42", "failed");
		expect(yield* enqueue("app", Revisions, alice, { as: "sent after failing" })).toBe("nothing");

		yield* enqueue("app", Revisions, { ...alice, revision: 43 }, { as: "revision 43" });

		yield* outcomes([
			["id of alice's revision 42", () => jobId("revision 42"), "5bdc4db6-9e8c-8736-b796-7f1526a0fc6f"],
			["stored jobs", () => stored("revisions"), [{ job: "revision 42" }, { job: "revision 43" }]],
		]);
	},
);
