import { Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { PermanentFailure } from "#server/PermanentFailure.ts";
import { accountSyncQueue, sync } from "#test/accountSyncQueue.ts";
import { database } from "#test/postgres/database.ts";
import { enqueued, reached, running, storedTogether, waiting } from "#test/postgres/traits.ts";
import { pullRequestQueue, pullRequestWorker, reconcile, refresh } from "#test/singletonQueueOptions.ts";
import { type Attempt, worker, workerBy } from "#test/workers.ts";

const Numbered = Schema.Struct({ id: Schema.Number });
const Orders = defineQueue({ name: "orders", queue: { retryLimit: 0 }, schema: Numbered });

database.it(
	"a stored payload that no longer decodes is dead-lettered without reaching the worker",
	[running("app", [worker(Orders, "succeeds")])],
	function* ({ adminSends, deadLettered, handled, untilDeadLettered }) {
		yield* adminSends(Orders.name, { id: null }, { as: "malformed order" });
		yield* untilDeadLettered(Orders, 1);

		yield* outcomes([
			["dead-lettered", () => deadLettered(Orders), ["malformed order"]],
			["handled payloads", () => handled(Orders), []],
		]);
	},
);

const ids = Array.from({ length: 30 }, (_, id) => id);
const Backlog = defineQueue({ name: "backlog", schema: Numbered });

database.it(
	"a worker works through a backlog of thirty jobs before its next poll",
	[
		storedTogether(
			Backlog,
			ids.map((id) => ({ as: `job ${id}`, data: { id } })),
		),
	],
	function* ({ attemptCounts, start, untilFinished }) {
		expect(yield* attemptCounts(Backlog)).toStrictEqual({});

		yield* start("app", [worker(Backlog, "succeeds")]);
		yield* untilFinished(Backlog, ids.length);

		expect(yield* attemptCounts(Backlog)).toStrictEqual(Object.fromEntries(ids.map((id) => [`job ${id}`, 1])));
	},
);

const Invoices = defineQueue({ name: "invoices", schema: Numbered });
const Receipts = defineQueue({ name: "receipts", schema: Numbered });

database.it(
	"a job already waiting when the worker starts can enqueue a follow-up at once, and the follow-up runs too",
	[storedTogether(Invoices, [{ as: "invoice 42", data: { id: 42 } }])],
	function* ({ handled, start, untilFinished }) {
		expect(yield* handled(Receipts)).toStrictEqual([]);

		yield* start("app", [worker(Invoices, { enqueues: (jobs) => jobs.enqueue(Receipts, { id: 42 }) }), worker(Receipts, "succeeds")]);
		yield* untilFinished(Receipts, 1);

		expect(yield* handled(Receipts)).toStrictEqual([{ id: 42 }]);
	},
);

const Mixed = defineQueue({ name: "mixed", queue: { retryBackoff: false, retryDelay: 0, retryLimit: 1 }, schema: Numbered });
const poisoned: Readonly<Record<number, Attempt>> = { 1: { fails: "Poison job" }, 2: { dies: "Poison job" }, 3: { failsWithText: "Poison job" } };

database.it(
	"a job that fails, dies or fails with plain text is tried again and keeps what it said, and the next job still runs",
	[
		storedTogether(
			Mixed,
			[1, 2, 3, 4].map((id) => ({ as: `job ${id}`, data: { id } })),
		),
	],
	function* ({ attemptCounts, job, start, untilSettled }) {
		expect(yield* attemptCounts(Mixed)).toStrictEqual({});

		yield* start("app", [workerBy(Mixed, ({ id }) => poisoned[id] ?? "succeeds")]);
		yield* untilSettled(Mixed, 4);

		const failed = expect.objectContaining({ error: "Error: Poison job", retryCount: 1, state: "failed" });
		yield* outcomes([
			["attempts", () => attemptCounts(Mixed), { "job 1": 2, "job 2": 2, "job 3": 2, "job 4": 1 }],
			["job 1", () => job("job 1"), failed],
			["job 2", () => job("job 2"), failed],
			["job 3", () => job("job 3"), failed],
			["job 4", () => job("job 4"), expect.objectContaining({ state: "completed" })],
		]);
	},
);

const keyed = [accountSyncQueue("stately"), accountSyncQueue("exclusive")];

database.it(
	"a stately or exclusive queue keyed by account keeps alice's second sync out while her first waits, and takes bob's",
	[running("app", keyed), ...keyed.map((queue) => enqueued(queue, sync("alice"), { as: `alice's ${queue.name}` }))],
	function* ({ answered, enqueue, job }) {
		for (const queue of keyed) {
			yield* enqueue("app", queue, sync("alice"), { as: "alice's second sync" });
			expect(yield* answered()).toBe("nothing");

			yield* enqueue("app", queue, sync("bob"), { as: `bob's ${queue.name}` });
			expect(yield* job(`bob's ${queue.name}`)).toMatchObject({ singletonKey: '[["account","string","bob"]]', state: "created" });
		}
	},
);

const Gated = pullRequestQueue();

database.it(
	"an entity's second job waits until its first has finished, while another entity's job runs alongside",
	[
		running("app", [pullRequestWorker(Gated, { reconcile: "succeeds", refresh: { waitsFor: "release" } })]),
		enqueued(Gated, refresh(42), { as: "refresh 42" }),
		waiting("release", "refresh 42 is running"),
	],
	function* ({ attempts, enqueue, job, open, untilJob }) {
		yield* enqueue("app", Gated, reconcile(42), { as: "reconcile 42" });
		yield* enqueue("app", Gated, reconcile(99), { as: "reconcile 99" });
		yield* untilJob("reconcile 99", "completed");

		yield* outcomes([
			["attempts", () => attempts(Gated), ["refresh 42", "reconcile 99"]],
			["reconcile 42", () => job("reconcile 42"), expect.objectContaining({ state: "created" })],
		]);

		yield* open("release");
		yield* untilJob("reconcile 42", "completed");

		expect(yield* attempts(Gated)).toStrictEqual(["refresh 42", "reconcile 99", "reconcile 42"]);
	},
);

const Retried = pullRequestQueue({ retryBackoff: false, retryDelay: 3600, retryLimit: 1 });

database.it(
	"an entity's next job runs while an earlier one for it waits to retry or was dead-lettered",
	[
		running("app", [
			workerBy(Retried, ({ _tag, pullRequestId }) => {
				if (_tag === "Reconcile") {
					return "succeeds";
				}
				return pullRequestId === 99 ? { failsWith: new PermanentFailure({ reason: "No such pull request" }) } : { fails: "Provider unavailable" };
			}),
		]),
		enqueued(Retried, refresh(42), { as: "refresh 42" }),
		reached("refresh 42", "retry"),
		enqueued(Retried, refresh(99), { as: "refresh 99" }),
		reached("refresh 99", "failed"),
	],
	function* ({ attempts, enqueue, untilJob }) {
		expect(yield* attempts(Retried)).toStrictEqual(["refresh 42", "refresh 99"]);

		for (const id of [42, 99]) {
			yield* enqueue("app", Retried, reconcile(id), { as: `reconcile ${id}` });
			yield* untilJob(`reconcile ${id}`, "completed");
		}

		expect(yield* attempts(Retried)).toStrictEqual(["refresh 42", "refresh 99", "reconcile 42", "reconcile 99"]);
	},
);
