import { Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { PermanentFailure } from "#server/PermanentFailure.ts";
import { database } from "#test/postgres/database.ts";
import { enqueued, enqueuedEarlier, enqueuedUntil, reached, running, waiting } from "#test/postgres/traits.ts";
import { type Attempt, worker, workerBy } from "#test/workers.ts";

const Numbered = Schema.Struct({ id: Schema.NumberFromString });
const Payments = defineQueue({ name: "payments", queue: { retryBackoff: false, retryDelay: 0, retryLimit: 2 }, schema: Numbered });

database.it(
	"a job that uses up its retries is listed as failed with its typed error, and its dead letter names the job and queue it came from",
	[enqueuedEarlier(Payments, { id: 42 }, { as: "payment 42" })],
	function* ({ attempts, listed, open, start, untilDeadLettered }) {
		const declined = { failsTyped: "Card declined" };
		yield* start("worker", [worker(Payments, { afterwards: declined, waitsFor: "the bank" }, declined)]);
		expect(yield* listed("worker", "failed", Payments)).toStrictEqual({ jobs: [], next: "no further page" });

		yield* open("the bank");
		yield* untilDeadLettered(Payments, 1);

		const stored = { data: { id: 42 }, retryLimit: 2 };
		yield* outcomes([
			["attempts", () => attempts(Payments), ["payment 42", "payment 42", "payment 42"]],
			[
				"failed jobs",
				() => listed("worker", "failed", Payments),
				{
					jobs: [
						{
							...stored,
							attempt: 3,
							error: "WorkerRejected: Card declined",
							job: "payment 42",
							queue: "payments",
							retryCount: 2,
							state: "failed",
							times: "3 UTC times in order",
						},
					],
					next: "no further page",
				},
			],
			[
				"dead letters",
				() => listed("worker", "dead-lettered", Payments),
				{
					jobs: [
						{
							...stored,
							attempt: 0,
							error: "none",
							job: "copy of payment 42",
							queue: "payments-dlq",
							retryCount: 0,
							source: "payment 42",
							sourceError: "WorkerRejected: Card declined",
							sourceQueue: "payments",
							state: "created",
							times: "1 UTC times in order",
						},
					],
					next: "no further page",
				},
			],
		]);
	},
);

const Orders = defineQueue({
	name: "orders",
	queue: { retryBackoff: false, retryDelay: 3600, retryLimit: 1 },
	schema: Numbered,
	worker: { localConcurrency: 2 },
});
const orders: Readonly<Record<number, readonly Attempt[]>> = {
	1: [{ failsWith: new PermanentFailure({ reason: "No such article" }) }],
	3: [{ waitsFor: "warehouse" }],
	4: ["succeeds"],
};

database.it(
	"retrying a failed job or one waiting to retry runs it again at once under its id, and leaves a running, completed or unknown job alone",
	[
		running("app", [workerBy(Orders, ({ id }, attempt) => orders[id]?.[attempt] ?? (attempt === 0 ? { fails: "Try again" } : "succeeds"))]),
		enqueuedUntil(Orders, { id: 1 }, { as: "failed order" }, "failed"),
		enqueued(Orders, { id: 2 }, { as: "waiting order" }),
		reached("waiting order", "retry"),
		enqueuedUntil(Orders, { id: 4 }, { as: "completed order" }, "completed"),
		enqueued(Orders, { id: 3 }, { as: "running order" }),
		waiting("warehouse", "the running order waits for the warehouse"),
	],
	function* ({ answered, ask, attemptCounts, job, retry, untilJob }) {
		for (const order of ["running order", "completed order"]) {
			yield* retry("app", order);
		}
		yield* ask("app", "retry an unknown order", Orders.retry("00000000-0000-4000-8000-000000000000"));
		expect(yield* answered()).toBe("done");

		for (const order of ["failed order", "waiting order"]) {
			yield* retry("app", order);
			yield* untilJob(order, "completed");
		}

		yield* outcomes([
			["attempts", () => attemptCounts(Orders), { "completed order": 1, "failed order": 2, "running order": 1, "waiting order": 2 }],
			["completed order", () => job("completed order"), expect.objectContaining({ retryCount: 0, state: "completed" })],
			["failed order", () => job("failed order"), expect.objectContaining({ data: { id: 1 }, state: "completed" })],
			["running order", () => job("running order"), expect.objectContaining({ retryCount: 0, state: "active" })],
			["waiting order", () => job("waiting order"), expect.objectContaining({ data: { id: 2 }, state: "completed" })],
		]);
	},
);

const Mail = defineQueue({ name: "mail", queue: { retryLimit: 0 }, schema: Numbered });

database.it(
	"a dead letter stays until a retry of its job succeeds, which clears every copy of that job and no other",
	[
		running("app", [worker(Mail, { fails: "Rejected" }, { fails: "Rejected again" }, { waitsFor: "delivery" })]),
		enqueuedUntil(Mail, { id: 42 }, { as: "mail 42" }, "failed"),
		enqueuedUntil(Mail, { id: 7 }, { as: "mail 7" }, "failed"),
	],
	function* ({ listedNames, open, retry, timePasses, untilJob, untilWaiting }) {
		yield* timePasses("1 second");
		yield* retry("app", "mail 42");
		yield* untilJob("mail 42", "failed");
		yield* retry("app", "mail 42");
		yield* untilWaiting("delivery");

		expect(yield* listedNames("app", "dead-lettered", Mail)).toStrictEqual(["copy of mail 42", "copy of mail 7", "copy of mail 42"]);

		yield* open("delivery");
		yield* untilJob("mail 42", "completed");

		expect(yield* listedNames("app", "dead-lettered", Mail)).toStrictEqual(["copy of mail 7"]);
	},
);

const Letters = defineQueue({ name: "letters", queue: { retryBackoff: false, retryDelay: 0, retryLimit: 3 }, schema: Schema.Struct({}) });

database.it(
	"a job that fails with PermanentFailure is not retried but failed with its reason, dead-lettered and logged as an error, and still runs when retried by hand",
	[
		running("app", [worker(Letters, { failsWith: new PermanentFailure({ reason: "No such address" }) }, "succeeds")]),
		enqueuedUntil(Letters, {}, { as: "the letter" }, "failed"),
	],
	function* ({ attempts, deadLettered, listed, listedNames, recordedJobLog, retry, untilJob }) {
		yield* outcomes([
			["attempts", () => attempts(Letters), ["the letter"]],
			["dead letters", () => deadLettered(Letters), ["the letter"]],
			[
				"failed jobs",
				() => listed("app", "failed", Letters),
				expect.objectContaining({
					jobs: [expect.objectContaining({ attempt: 1, error: "PermanentFailure: No such address", job: "the letter" })],
				}),
			],
			["log", () => recordedJobLog("the letter"), [{ level: "Error", message: "Job attempt failed" }]],
		]);

		yield* retry("app", "the letter");
		yield* untilJob("the letter", "completed");

		yield* outcomes([
			["attempts", () => attempts(Letters), ["the letter", "the letter"]],
			["failed jobs", () => listedNames("app", "failed", Letters), []],
		]);
	},
);
