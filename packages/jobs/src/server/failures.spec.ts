import { Effect, Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { PermanentFailure } from "#server/PermanentFailure.ts";
import { inTurn, waitsAt } from "#test/attempts.ts";
import { enqueued, enqueuedEarlier, jobsStory, reached, running, waiting } from "#test/jobsStory.ts";

const Numbered = Schema.Struct({ id: Schema.NumberFromString });
const Payments = defineQueue({ name: "payments", queue: { retryBackoff: false, retryDelay: 0, retryLimit: 2 }, schema: Numbered });

class CardDeclined extends Schema.TaggedError<CardDeclined>()("CardDeclined", { message: Schema.String }) {}
const declined = new CardDeclined({ message: "Not enough money" });
const declinedAsStored = { _tag: "CardDeclined", message: "Not enough money" };

jobsStory.it(
	"a job that uses up its retries is listed as failed with its typed error, and its dead letter names the job and queue it came from",
	[
		enqueuedEarlier(Payments, { id: 42 }, { as: "payment 42" }),
		running("worker", [Payments.handle(() => inTurn(Effect.andThen(waitsAt("the bank"), declined), declined))]),
		waiting("the bank"),
	],
	function* ({ attempts, listed, open, untilJob }) {
		expect(yield* listed("worker", "failed", Payments)).toStrictEqual([]);

		yield* open("the bank");
		yield* untilJob("payment 42", "failed");

		const stored = { data: { id: 42 }, retryLimit: 2 };
		const never = "nothing";
		yield* outcomes([
			["attempts", () => attempts(Payments), ["payment 42", "payment 42", "payment 42"]],
			[
				"failed jobs",
				() => listed("worker", "failed", Payments),
				[{ ...stored, attempt: 3, job: "payment 42", output: declinedAsStored, queue: "payments", retryCount: 2, state: "failed" }],
			],
			[
				"dead letters",
				() => listed("worker", "dead-lettered", Payments),
				[
					{
						...stored,
						attempt: 0,
						completedOn: never,
						job: "copy of payment 42",
						output: null,
						queue: "payments-dlq",
						retryCount: 0,
						sourceOutput: declinedAsStored,
						sourceQueue: "payments",
						startedOn: never,
						state: "created",
					},
				],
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

jobsStory.it(
	"retrying a failed job or one waiting to retry runs it again at once under its id, and leaves a running, completed or unknown job alone",
	[
		running("app", [
			Orders.handle(({ id }) => {
				const attempts = [
					inTurn(new PermanentFailure({ reason: "No such article" }), Effect.void),
					inTurn(Effect.fail("Try again"), Effect.void),
					waitsAt("the warehouse"),
				];
				return attempts[id] ?? Effect.void;
			}),
		]),
		enqueued(Orders, { id: 0 }, { as: "failed order" }),
		reached("failed order", "failed"),
		enqueued(Orders, { id: 1 }, { as: "waiting order" }),
		reached("waiting order", "retry"),
		enqueued(Orders, { id: 3 }, { as: "completed order" }),
		reached("completed order", "completed"),
		enqueued(Orders, { id: 2 }, { as: "running order" }),
		waiting("the warehouse"),
	],
	function* ({ asks, attemptCounts, job, retry, untilJob }) {
		for (const order of ["running order", "completed order"]) {
			yield* retry("app", order);
		}
		expect(yield* asks("app", Orders.retry("00000000-0000-4000-8000-000000000000"))).toBe("done");

		for (const order of ["failed order", "waiting order"]) {
			yield* retry("app", order);
			yield* untilJob(order, "completed");
		}

		yield* outcomes([
			["attempts", () => attemptCounts(Orders), { "completed order": 1, "failed order": 2, "running order": 1, "waiting order": 2 }],
			["completed order", () => job("completed order"), { retryCount: 0, state: "completed" }],
			["failed order", () => job("failed order"), { data: { id: 0 } }],
			["running order", () => job("running order"), { retryCount: 0, state: "active" }],
			["waiting order", () => job("waiting order"), { data: { id: 1 } }],
		]);
	},
);

const Mail = defineQueue({ name: "mail", queue: { retryLimit: 0 }, schema: Numbered });

jobsStory.it(
	"a dead letter stays until a retry of its job succeeds, which clears every copy of that job and no other",
	[
		running("app", [Mail.handle(() => inTurn(Effect.fail("Rejected"), Effect.fail("Rejected again"), waitsAt("delivery")))]),
		enqueued(Mail, { id: 42 }, { as: "mail 42" }),
		reached("mail 42", "failed"),
		enqueued(Mail, { id: 7 }, { as: "mail 7" }),
		reached("mail 7", "failed"),
	],
	function* ({ deadLettered, open, retry, untilJob, untilWaiting }) {
		yield* retry("app", "mail 42");
		yield* untilJob("mail 42", "failed");
		yield* retry("app", "mail 42");
		yield* untilWaiting("delivery");

		expect(yield* deadLettered(Mail)).toStrictEqual(["copy of mail 7", "copy of mail 42", "copy of mail 42"]);

		yield* open("delivery");
		yield* untilJob("mail 42", "completed");

		expect(yield* deadLettered(Mail)).toStrictEqual(["copy of mail 7"]);
	},
);

const Letters = defineQueue({ name: "letters", queue: { retryBackoff: false, retryDelay: 0, retryLimit: 3 }, schema: Schema.Struct({}) });

jobsStory.it(
	"a job that fails with PermanentFailure is not retried but failed with its reason, dead-lettered and logged as an error, and still runs when retried by hand",
	[
		running("app", [Letters.handle(() => inTurn(new PermanentFailure({ reason: "No such address" }), Effect.void))]),
		enqueued(Letters, {}, { as: "the letter" }),
		reached("the letter", "failed"),
	],
	function* ({ attempts, deadLettered, jobLogs, listed, retry, untilJob }) {
		const output = { _tag: "PermanentFailure", message: "No such address" };
		yield* outcomes([
			["attempts", () => attempts(Letters), ["the letter"]],
			["dead letters", () => deadLettered(Letters), ["copy of the letter"]],
			["failed jobs", () => listed("app", "failed", Letters), [{ attempt: 1, job: "the letter", output }]],
			["log", () => jobLogs("the letter"), [{ level: "Error", message: "Job attempt failed" }]],
		]);

		yield* retry("app", "the letter");
		yield* untilJob("the letter", "completed");

		yield* outcomes([
			["attempts", () => attempts(Letters), ["the letter", "the letter"]],
			["failed jobs", () => listed("app", "failed", Letters), []],
		]);
	},
);
