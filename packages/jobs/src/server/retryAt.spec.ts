import { Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineSchedule } from "#server/defineSchedule.ts";
import { defineQueue } from "#server/definition.ts";
import { database } from "#test/postgres/database.ts";
import {
	claimTimedOut,
	deferred,
	deferredDaily,
	enqueued,
	joined,
	running,
	stoppedAfterwards,
	storedTogether,
	waiting,
} from "#test/postgres/traits.ts";
import { scheduled, worker, workerBy } from "#test/workers.ts";

const Sync = defineQueue({
	name: "sync",
	queue: { policy: "stately", retryLimit: 0 },
	schema: Schema.Struct({ account: Schema.String }),
});
const Yearly = defineSchedule({ cron: "0 0 1 1 *", name: "yearly", queue: { retryLimit: 0 } });

database.it(
	"a job or scheduled run that asks to wait stays untaken while others run, then runs again when its time comes, without spending a retry",
	[
		running("app", [
			workerBy(Sync, ({ account }, attempt) =>
				account === "ada" && attempt === 0 ? { defers: "Provider quota", until: { afterMillis: 1500 } } : "succeeds",
			),
			scheduled(Yearly, { defers: "Provider quota", until: { afterMillis: 1500 } }, "succeeds"),
		]),
	],
	function* ({
		adminSends,
		attempts,
		deadLettered,
		deferrals,
		deferralsKept,
		enqueue,
		job,
		storedJobs,
		timePasses,
		untilDeferred,
		untilFinished,
		untilJob,
		untilWakeScheduled,
	}) {
		yield* enqueue("app", Sync, { account: "ada" }, { as: "ada's sync", singletonKey: "ada" });
		yield* adminSends("yearly", { retained: true }, { as: "yearly run", singletonKey: "schedule-key" });
		yield* untilDeferred("app", Sync, 1);
		yield* untilDeferred("app", Yearly, 1);
		yield* enqueue("app", Sync, { account: "bob" }, { as: "bob's sync", singletonKey: "bob" });
		yield* untilJob("bob's sync", "completed");

		yield* outcomes([
			["attempts", () => attempts(Sync), ["ada's sync", "bob's sync"]],
			["deferrals", () => deferrals("app", Sync), [{ at: "the time the worker asked for", reason: "Provider quota" }]],
			["dead-lettered", () => deadLettered(Sync), []],
		]);

		yield* untilWakeScheduled("2 seconds");
		yield* timePasses(1501);
		yield* untilFinished(Sync, 2);
		yield* untilFinished(Yearly, 1);

		yield* outcomes([
			["deferrals", () => deferralsKept("ada's sync"), ["ran again at or after the deferral time"]],
			["ada's sync", () => job("ada's sync"), expect.objectContaining({ retryCount: 0, singletonKey: "ada" })],
			[
				"yearly run",
				() => storedJobs("yearly"),
				[expect.objectContaining({ data: { retained: true }, job: "yearly run", retryCount: 0, singletonKey: "schedule-key" })],
			],
		]);
	},
);

const Limited = defineQueue({
	name: "limited",
	queue: { expireInSeconds: 60, retryBackoff: false, retryDelay: 0, retryLimit: 3 },
	schema: Schema.Struct({}),
	worker: { batchSize: 1 },
});
const deferring = worker(
	Limited,
	...Array.from({ length: 10 }, () => ({ defers: "Quota", until: "tomorrow" }) as const),
	{ defers: "Quota again", until: "tomorrow" },
	{ fails: "Unavailable" },
	"succeeds",
);

database.it(
	"a job may defer ten times, and that count survives a restart and a worker that vanished with it, then a further deferral spends an ordinary retry",
	[
		running("first", [deferring]),
		enqueued(Limited, {}, { as: "job", by: "first" }),
		deferredDaily(Limited, 10, "first"),
		stoppedAfterwards("first"),
		claimTimedOut("job"),
	],
	function* ({ handlerCounts, start, untilJob }) {
		yield* start("second", [deferring]);
		yield* untilJob("job", "completed");

		expect(yield* handlerCounts(Limited)).toStrictEqual([
			...Array.from({ length: 10 }, (_, deferralCount) => ({ deferralCount, retryCount: 0 })),
			{ deferralCount: 10, retryCount: 1 },
			{ deferralCount: 10, retryCount: 2 },
			{ deferralCount: 10, retryCount: 3 },
		]);
	},
);

const Stately = defineQueue({
	name: "stately",
	queue: { policy: "stately", retryLimit: 0 },
	schema: Schema.Struct({}),
	worker: { batchSize: 1, localConcurrency: 2 },
});

database.it(
	"two stately jobs for one account both wait until tomorrow, then run one at a time and both complete without spending a retry",
	[
		running("app", [worker(Stately, { defers: "Quota", until: "tomorrow" }, { waitsFor: "resumed" })]),
		enqueued(Stately, {}, { as: "first", singletonKey: "account" }),
		deferred(Stately, 1),
	],
	function* ({ attemptCounts, deadLettered, enqueue, open, storedJobs, storedStateCounts, timePasses, untilDeferred, untilSettled, untilWaiting }) {
		yield* enqueue("app", Stately, {}, { as: "second", singletonKey: "account" });
		yield* untilDeferred("app", Stately, 2);

		yield* timePasses("1 day");
		yield* untilWaiting("resumed");

		expect(yield* storedStateCounts("stately")).toStrictEqual({ active: 1, retry: 1 });

		yield* open("resumed");
		yield* untilSettled(Stately, 2);

		yield* outcomes([
			["attempts", () => attemptCounts(Stately), { first: 2, second: 2 }],
			["dead-lettered", () => deadLettered(Stately), []],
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

const Reclaimed = defineQueue({ name: "reclaimed", schema: Schema.Struct({ id: Schema.Number }), worker: { batchSize: 2 } });

database.it(
	"a deferred job that another worker has taken over stays running when the batch it came from finishes",
	[
		storedTogether(Reclaimed, [
			{ as: "deferred job", data: { id: 1 }, priority: 10 },
			{ as: "slow job", data: { id: 2 }, priority: 9 },
		]),
		running("app", [workerBy(Reclaimed, ({ id }) => (id === 1 ? { defers: "Next fetch", until: "now" } : { waitsFor: "slow" }))], {
			handsBatchesOver: "by priority",
		}),
		waiting("slow", "the slow job of the same batch is still running"),
		joined("sibling", [worker(Reclaimed, { waitsFor: "sibling" })]),
		waiting("sibling", "the sibling has taken over the deferred job"),
	],
	function* ({ job, open, stop }) {
		yield* open("slow");
		yield* stop("app");

		yield* outcomes([
			["slow job", () => job("slow job"), expect.objectContaining({ state: "completed" })],
			["deferred job", () => job("deferred job"), expect.objectContaining({ retryCount: 0, state: "active" })],
		]);
	},
);
