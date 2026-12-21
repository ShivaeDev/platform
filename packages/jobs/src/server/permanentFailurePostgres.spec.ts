import { Effect, Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { PermanentFailure } from "#server/PermanentFailure.ts";
import { database } from "#test/postgres/database.ts";
import { enqueued, enqueuedUntil, running } from "#test/postgres/traits.ts";
import { worker } from "#test/workers.ts";

const Letters = defineQueue({
	name: "letters",
	queue: { retryBackoff: false, retryDelay: 0, retryLimit: 3 },
	schema: Schema.Struct({}),
	worker: { pollingIntervalSeconds: 0.5 },
});

const refusesOnce = running("app", [worker(Letters, { failsWith: new PermanentFailure({ reason: "No such address" }) }, "succeeds")]);

database.it(
	"a job whose handler fails with PermanentFailure runs once, is listed as failed with the reason and is dead-lettered",
	[refusesOnce, enqueued(Letters, {}, { as: "the letter" })],
	function* ({ attempts, deadLettered, listed, untilJob }) {
		yield* untilJob("the letter", "failed");

		yield* outcomes([
			["attempts", () => attempts(Letters), ["the letter"]],
			[
				"failed listing",
				() => listed("app", "failed", Letters),
				{ jobs: [{ attempt: 1, error: "PermanentFailure: No such address", job: "the letter", state: "failed" }] },
			],
			["dead-lettered", () => deadLettered(Letters), ["the letter"]],
		]);
	},
);

database.it(
	"retrying a permanently failed job runs it again and takes it off the failed listing",
	[refusesOnce, enqueuedUntil(Letters, {}, { as: "the letter" }, "failed")],
	function* ({ attempts, listedNames, pollNow, retry, untilJob }) {
		expect(yield* listedNames("app", "failed", Letters)).toStrictEqual(["the letter"]);

		yield* retry("app", "the letter");
		yield* pollNow("app", Letters);
		yield* untilJob("the letter", "completed");

		yield* outcomes([
			["attempts", () => attempts(Letters), ["the letter", "the letter"]],
			["failed jobs", () => listedNames("app", "failed", Letters), []],
		]);
	},
);

database.it(
	"a PermanentFailure whose retries the database refuses to give up still fails its attempt, logs why, and the job retries as before",
	[
		running("app", [worker(Letters, { failsWith: new PermanentFailure({ reason: "No such address" }) }, "succeeds")], {
			retryLimitWritesFailWith: "retry limits are locked",
		}),
		enqueued(Letters, {}, { as: "the letter" }),
	],
	function* ({ attempts, logged, untilJob }) {
		yield* untilJob("the letter", "completed");

		yield* outcomes([
			["attempts", () => attempts(Letters), ["the letter", "the letter"]],
			[
				"logged refusal",
				() =>
					Effect.map(logged("app"), (lines) =>
						lines.filter((line) => JSON.stringify(line).includes("retry limits are locked")).map(({ level }) => level),
					),
				["Error"],
			],
		]);
	},
);
