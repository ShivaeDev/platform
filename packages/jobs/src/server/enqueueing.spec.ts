import { Effect, Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { accountSyncQueue, sync } from "#test/accountSyncQueue.ts";
import { database } from "#test/postgres/database.ts";
import { enqueued, reached, running, storedTogether } from "#test/postgres/traits.ts";
import { worker } from "#test/workers.ts";

const Reports = defineQueue({
	name: "reports",
	queue: { retryLimit: 0 },
	schema: Schema.Struct({ id: Schema.NumberFromString.check(Schema.isFinite()) }),
});

database.it(
	"a payload reaches the worker as it was sent, and one that cannot be encoded is refused and never stored",
	[running("app", [worker(Reports, "succeeds")])],
	function* ({ answered, ask, enqueue, handled, storedJobCount, untilJob }) {
		yield* ask("app", "enqueue a report without a finite id", (jobs) => jobs.enqueue(Reports, { id: Number.NaN }));
		expect(yield* answered()).toBe('encode reports payload failed with Expected a finite number\n  at ["id"]');

		yield* enqueue("app", Reports, { id: 42 }, { as: "report 42" });
		yield* untilJob("report 42", "completed");

		yield* outcomes([
			["handled payloads", () => handled(Reports), [{ id: 42 }]],
			["stored jobs", () => storedJobCount("reports"), 1],
		]);
	},
);

database.it(
	"a job one process sends starts in another's idle worker before its next poll, also on a queue from before jobs started at once",
	[storedTogether(Reports, [{ as: "report 1", data: { id: "1" } }]), running("web", [Reports]), running("worker", [worker(Reports, "succeeds")])],
	function* ({ attempts, enqueue, untilFinished }) {
		yield* untilFinished(Reports, 1);
		expect(yield* attempts(Reports)).toStrictEqual(["report 1"]);

		yield* enqueue("web", Reports, { id: 42 }, { as: "report 42" });

		yield* untilFinished(Reports, 2);
		expect(yield* attempts(Reports)).toStrictEqual(["report 1", "report 42"]);
	},
);

database.it(
	"a job enqueued inside a SQL transaction exists only if the transaction commits",
	[running("app", [Reports])],
	function* ({ answered, enqueueInTransaction, job, seenBeforeCommit, storedStates }) {
		yield* enqueueInTransaction("app", Reports, { id: 41 }, { as: "undone report" }, "rolls back");
		expect(yield* answered()).toBe("undone report");

		yield* enqueueInTransaction("app", Reports, { id: 42 }, { as: "report 42" }, "commits");

		yield* outcomes([
			["report 42", () => job("report 42"), expect.objectContaining({ data: { id: 42 }, state: "created" })],
			["report 42 before the commit", () => seenBeforeCommit(), "missing"],
			["stored jobs", () => storedStates("reports"), { "report 42": "created" }],
		]);
	},
);

const Syncs = accountSyncQueue("stately");

database.it(
	"alice's waiting sync, which stands in for the one that her unsaved change asks for, starts only once the change is saved",
	[running("web", [Syncs]), enqueued(Syncs, sync("alice"), { as: "alice's waiting sync", by: "web" })],
	function* ({ attempts, enqueue, enqueueWhile, start, untilJob }) {
		const workerIsBusy = Effect.gen(function* () {
			yield* start("worker", [worker(Syncs, "succeeds")]);
			yield* enqueue("web", Syncs, sync("bob"), { as: "bob's sync" });
			yield* untilJob("bob's sync", "completed");
			expect(yield* attempts(Syncs)).toStrictEqual(["bob's sync"]);
		});
		yield* enqueueWhile("web", Syncs, sync("alice"), { as: "alice's second sync" }, workerIsBusy);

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

database.it(
	"a job sent twice under one identity is stored once, also while the first waits to retry or has failed, and its id is the same in every release",
	[running("app", [worker(Revisions, { fails: "Unavailable" })]), enqueued(Revisions, alice, { as: "revision 42" }), reached("revision 42", "retry")],
	function* ({ answered, enqueue, jobId, storedJobCount, timePasses, untilJob }) {
		yield* enqueue("app", Revisions, { ...alice, note: "changed" }, { as: "sent again while waiting" });
		expect(yield* answered()).toBe("nothing");

		yield* timePasses("1 hour");
		yield* untilJob("revision 42", "failed");
		yield* enqueue("app", Revisions, alice, { as: "sent again after failing" });
		expect(yield* answered()).toBe("nothing");

		yield* enqueue("app", Revisions, { ...alice, revision: 43 }, { as: "revision 43" });

		yield* outcomes([
			["answer for another revision", () => answered(), "revision 43"],
			["id of alice's revision 42", () => jobId("revision 42"), "5bdc4db6-9e8c-8736-b796-7f1526a0fc6f"],
			["stored jobs", () => storedJobCount("revisions"), 2],
		]);
	},
);
