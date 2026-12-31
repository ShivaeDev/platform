import { Effect, Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { PermanentFailure } from "#server/PermanentFailure.ts";
import { waitsAt } from "#test/attempts.ts";
import { enqueued, jobsStory, reached, running, storedTogether, waiting } from "#test/jobsStory.ts";

const Numbered = Schema.Struct({ id: Schema.Number });
const Orders = defineQueue({ name: "orders", queue: { retryLimit: 0 }, schema: Numbered });

jobsStory.it(
	"a stored payload that no longer decodes is dead-lettered without reaching the worker",
	[running("app", [Orders.handle(Effect.succeed)])],
	function* ({ adminSends, deadLettered, handled, untilJob }) {
		yield* adminSends(Orders, { id: null }, { as: "malformed order" });
		yield* untilJob("malformed order", "failed");

		yield* outcomes([
			["dead-lettered", () => deadLettered(Orders), ["copy of malformed order"]],
			["handled payloads", () => handled(Orders), [{ _tag: "PgBossPayloadError", direction: "decode" }]],
		]);
	},
);

const ids = Array.from({ length: 30 }, (_, id) => id);
const Backlog = defineQueue({ name: "backlog", schema: Numbered });

jobsStory.it(
	"a worker works through a backlog of thirty jobs before its next poll",
	[
		storedTogether(
			Backlog,
			ids.map((id) => ({ as: `job ${id}`, data: { id } })),
		),
	],
	function* ({ attemptCounts, start, untilAttempts }) {
		yield* start("app", [Backlog.handle(() => Effect.void)]);
		yield* untilAttempts(Backlog, ids.length, "ended");

		expect(yield* attemptCounts(Backlog)).toStrictEqual(Object.fromEntries(ids.map((id) => [`job ${id}`, 1])));
	},
);

const Invoices = defineQueue({ name: "invoices", schema: Numbered });
const Receipts = defineQueue({ name: "receipts", schema: Numbered });

jobsStory.it(
	"a job already waiting when the worker starts can enqueue a follow-up at once, and the follow-up runs too",
	[storedTogether(Invoices, [{ as: "invoice 42", data: { id: 42 } }])],
	function* ({ handled, start, untilAttempts }) {
		yield* start("app", [Invoices.handle(({ id }) => Receipts.enqueue({ id })), Receipts.handle(Effect.succeed)]);
		yield* untilAttempts(Receipts, 1, "ended");

		expect(yield* handled(Receipts)).toStrictEqual([{ id: 42 }]);
	},
);

const Mixed = defineQueue({ name: "mixed", queue: { retryBackoff: false, retryDelay: 0, retryLimit: 1 }, schema: Numbered });
const poison: readonly Effect.Effect<never, unknown>[] = [
	Effect.fail(new Error("Poison job")),
	Effect.die(new Error("Poison job")),
	Effect.fail("Poison job"),
];

jobsStory.it(
	"a job that fails, dies or fails with plain text is tried again and keeps what it said, and the next job still runs",
	[
		storedTogether(
			Mixed,
			[0, 1, 2, 3].map((id) => ({ as: `job ${id}`, data: { id } })),
		),
	],
	function* ({ attemptCounts, start, stored, untilJob }) {
		yield* start("app", [Mixed.handle(({ id }) => poison[id] ?? Effect.void)]);
		for (const id of poison.keys()) {
			yield* untilJob(`job ${id}`, "failed");
		}
		yield* untilJob("job 3", "completed");

		const failed = { output: { _tag: "Error", message: "Poison job" }, retryCount: 1 };
		yield* outcomes([
			["attempts", () => attemptCounts(Mixed), { "job 0": 2, "job 1": 2, "job 2": 2, "job 3": 1 }],
			["jobs", () => stored("mixed"), [failed, failed, failed, { retryCount: 0 }]],
		]);
	},
);

const keyed = (["stately", "exclusive"] as const).map((policy) =>
	defineQueue({ key: ["account"], name: `sync-${policy}`, queue: { policy }, schema: Schema.Struct({ account: Schema.String }) }),
);

jobsStory.it(
	"a stately or exclusive queue keyed by account keeps alice's second sync out while her first waits, and takes bob's",
	[running("app", keyed), ...keyed.map((queue) => enqueued(queue, { account: "alice" }, { as: `alice's ${queue.name}` }))],
	function* ({ enqueue, stored }) {
		for (const queue of keyed) {
			expect(yield* enqueue("app", queue, { account: "alice" }, { as: "alice's second sync" })).toBe("nothing");
			yield* enqueue("app", queue, { account: "bob" }, { as: `bob's ${queue.name}` });

			expect(yield* stored(queue.name)).toMatchObject([
				{ job: `alice's ${queue.name}`, singletonKey: '[["account","string","alice"]]' },
				{ job: `bob's ${queue.name}`, singletonKey: '[["account","string","bob"]]', state: "created" },
			]);
		}
	},
);

const pullRequests = {
	key: ["id"],
	name: "pull-requests",
	schema: Schema.Struct({ id: Schema.NumberFromString, task: Schema.Literals(["refresh", "reconcile"]) }),
	worker: { localConcurrency: 3 },
} as const;
const PullRequests = defineQueue({ ...pullRequests, queue: { policy: "singleton" } });

jobsStory.it(
	"an entity's second job waits until its first has finished, while another entity's job runs alongside",
	[
		running("app", [PullRequests.handle(({ task }) => (task === "refresh" ? waitsAt("the refresh") : Effect.void))]),
		enqueued(PullRequests, { id: 42, task: "refresh" }, { as: "refresh 42" }),
		waiting("the refresh"),
	],
	function* ({ attempts, enqueue, job, open, untilJob }) {
		yield* enqueue("app", PullRequests, { id: 42, task: "reconcile" }, { as: "reconcile 42" });
		yield* enqueue("app", PullRequests, { id: 99, task: "reconcile" }, { as: "reconcile 99" });
		yield* untilJob("reconcile 99", "completed");

		yield* outcomes([
			["attempts", () => attempts(PullRequests), ["refresh 42", "reconcile 99"]],
			["reconcile 42", () => job("reconcile 42"), { state: "created" }],
		]);

		yield* open("the refresh");
		yield* untilJob("reconcile 42", "completed");

		expect(yield* attempts(PullRequests)).toStrictEqual(["refresh 42", "reconcile 99", "reconcile 42"]);
	},
);

const Retried = defineQueue({
	...pullRequests,
	queue: { policy: "singleton", retryBackoff: false, retryDelay: 3600, retryLimit: 1 },
});

jobsStory.it(
	"an entity's next job runs while an earlier one for it waits to retry or was dead-lettered",
	[
		running("app", [
			Retried.handle(({ id, task }) =>
				task === "refresh" ? Effect.fail(id === 99 ? new PermanentFailure({ reason: "No such pull request" }) : "Provider unavailable") : Effect.void,
			),
		]),
		enqueued(Retried, { id: 42, task: "refresh" }, { as: "refresh 42" }),
		reached("refresh 42", "retry"),
		enqueued(Retried, { id: 99, task: "refresh" }, { as: "refresh 99" }),
		reached("refresh 99", "failed"),
	],
	function* ({ attempts, enqueue, untilJob }) {
		for (const id of [42, 99]) {
			yield* enqueue("app", Retried, { id, task: "reconcile" }, { as: `reconcile ${id}` });
			yield* untilJob(`reconcile ${id}`, "completed");
		}

		expect(yield* attempts(Retried)).toStrictEqual(["refresh 42", "refresh 99", "reconcile 42", "reconcile 99"]);
	},
);
