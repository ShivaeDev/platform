import { Effect, Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineSchedule } from "#server/defineSchedule.ts";
import { defineQueue } from "#server/definition.ts";
import { inTurn, retryIn, waitsAt } from "#test/attempts.ts";
import { enqueued, jobsStory, reached, running } from "#test/jobsStory.ts";

const Sync = defineQueue({
	key: ["account"],
	name: "sync",
	queue: { policy: "stately", retryLimit: 0 },
	schema: Schema.Struct({ account: Schema.String }),
});
const Yearly = defineSchedule({ cron: "0 0 1 1 *", name: "yearly", queue: { retryLimit: 0 } });
const quota = retryIn("1500 millis", "Provider quota");

jobsStory.it(
	"a job or scheduled run that asks to wait stays untaken while others run, then runs again when its time comes, without spending a retry",
	[
		running("app", [
			Sync.handle(({ account }) => (account === "ada" ? inTurn(quota, Effect.void) : Effect.void)),
			Yearly.run(inTurn(quota, Effect.void)),
		]),
	],
	function* ({ adminSends, attempts, deadLettered, enqueue, job, stored, timePasses, untilAttempts, untilJob, untilWakeScheduled }) {
		yield* enqueue("app", Sync, { account: "ada" }, { as: "ada's sync" });
		yield* adminSends(Yearly, { retained: true }, { as: "yearly run", singletonKey: "schedule-key" });
		yield* untilJob("ada's sync", "retry");
		yield* untilJob("yearly run", "retry");
		yield* enqueue("app", Sync, { account: "bob" }, { as: "bob's sync" });
		yield* untilJob("bob's sync", "completed");

		yield* outcomes([
			["attempts", () => attempts(Sync), ["ada's sync", "bob's sync"]],
			["ada's sync", () => job("ada's sync"), { output: { jobDeferral: { reason: "Provider quota" } }, startedOn: null }],
			["dead-lettered", () => deadLettered(Sync), []],
		]);

		yield* untilWakeScheduled("2 seconds");
		yield* timePasses(1501);
		yield* untilAttempts(Sync, 3, "ended");
		yield* untilAttempts(Yearly, 2, "ended");
		yield* untilJob("yearly run", "completed");

		yield* outcomes([
			["ada's sync", () => job("ada's sync"), { retryCount: 0, singletonKey: '[["account","string","ada"]]' }],
			["yearly run", () => stored("yearly"), [{ data: { retained: true }, retryCount: 0, singletonKey: "schedule-key" }]],
		]);
	},
);

const Limited = defineQueue({
	name: "limited",
	queue: { expireInSeconds: 60, retryBackoff: false, retryDelay: 0, retryLimit: 3 },
	schema: Schema.Struct({}),
});
const tomorrow = retryIn("1 day", "Quota");
const deferring = Limited.handle(() => inTurn(...Array.from({ length: 11 }, () => tomorrow), Effect.fail("Unavailable"), Effect.void));

jobsStory.it(
	"a job may defer ten times, and that count survives a restart and a worker that vanished with it, then a further deferral spends an ordinary retry",
	[running("first", [deferring]), enqueued(Limited, {}, { as: "job", by: "first" })],
	function* ({ claimedByVanishedWorker, monitorPasses, retryCounts, start, stop, timePasses, untilAttempts, untilJob }) {
		for (const day of Array.from({ length: 10 }, (_, index) => index + 1)) {
			yield* untilAttempts(Limited, day, "ended");
			yield* untilJob("job", "retry");
			yield* day === 10 ? stop("first") : Effect.void;
			yield* timePasses("1 day");
		}
		yield* claimedByVanishedWorker("job");
		yield* timePasses("61 seconds");
		yield* monitorPasses("limited");

		yield* start("second", [deferring]);
		yield* untilJob("job", "completed");

		expect(yield* retryCounts(Limited)).toStrictEqual([...Array.from({ length: 10 }, () => 0), 1, 2, 3]);
	},
);

const Stately = defineQueue({
	key: ["account"],
	name: "stately",
	queue: { policy: "stately", retryLimit: 0 },
	schema: Schema.Struct({ account: Schema.String }),
	worker: { localConcurrency: 2 },
});

jobsStory.it(
	"two stately jobs for one account both wait until tomorrow, then run one at a time and both complete without spending a retry",
	[
		running("app", [Stately.handle(() => inTurn(tomorrow, waitsAt("the quota")))]),
		enqueued(Stately, { account: "ada" }, { as: "first" }),
		reached("first", "retry"),
		enqueued(Stately, { account: "ada" }, { as: "second" }),
		reached("second", "retry"),
	],
	function* ({ attemptCounts, deadLettered, open, stored, timePasses, untilJob, untilWaiting }) {
		yield* timePasses("1 day");
		yield* untilWaiting("the quota");

		expect((yield* stored("stately")).map(({ state }) => state).sort()).toStrictEqual(["active", "retry"]);

		yield* open("the quota");
		yield* untilJob("first", "completed");
		yield* untilJob("second", "completed");

		yield* outcomes([
			["attempts", () => attemptCounts(Stately), { first: 2, second: 2 }],
			["dead-lettered", () => deadLettered(Stately), []],
			["stored jobs", () => stored("stately"), [{ retryCount: 0 }, { retryCount: 0 }]],
		]);
	},
);
