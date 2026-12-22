import { Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { database } from "#test/postgres/database.ts";
import { enqueued, failedByAnOlderWriter, running } from "#test/postgres/traits.ts";

const Failed = defineQueue({ name: "failure-details", queue: { retryLimit: 0 }, schema: Schema.Struct({}) });

const diagnostics = { cause: { message: "cause-secret" }, stack: "stack-secret" };

database.it(
	"job details and listings show a failure an older version stored, wrapped or not, by tag and message with its secrets and diagnostic fields left out",
	[
		running("app", [Failed]),
		enqueued(Failed, {}, { as: "rejected job" }),
		failedByAnOlderWriter("rejected job", { ...diagnostics, _tag: "LegacyRejected", message: "delivery rejected: password=stored-secret" }),
		enqueued(Failed, {}, { as: "timed-out job" }),
		failedByAnOlderWriter("timed-out job", { value: { ...diagnostics, message: "job timed out" } }),
	],
	function* ({ deadLetterSourceOutput, jobOutput, listedOutputs, listedSourceOutputs }) {
		const rejected = { _tag: "LegacyRejected", message: "delivery rejected: password=<redacted>" };
		const timedOut = { _tag: "Error", message: "job timed out" };

		yield* outcomes([
			["rejected job", () => jobOutput("rejected job"), rejected],
			["timed-out job", () => jobOutput("timed-out job"), timedOut],
			["listed failures", () => listedOutputs("app", "failed", Failed), [timedOut, rejected]],
			["rejected job's dead letter", () => deadLetterSourceOutput("rejected job"), rejected],
			["timed-out job's dead letter", () => deadLetterSourceOutput("timed-out job"), timedOut],
			["listed dead letters", () => listedSourceOutputs("app", Failed), [timedOut, rejected]],
		]);
	},
);

database.it(
	"reading a job, failed jobs or dead letters whose stored failure is invalid fails with a payload decode error",
	[running("app", [Failed]), enqueued(Failed, {}, { as: "invalid failure" }), failedByAnOlderWriter("invalid failure", { value: { message: 42 } })],
	function* ({ answered, ask, askForJob }) {
		yield* askForJob("invalid failure");
		expect(yield* answered()).toContain("decode failure-details payload failed with");

		yield* ask("app", "list failed jobs", (jobs) => jobs.failedJobs(Failed, { limit: 10 }));
		expect(yield* answered()).toContain("decode failure-details payload failed with");

		yield* ask("app", "list dead letters", (jobs) => jobs.deadLetteredJobs(Failed, { limit: 10 }));
		expect(yield* answered()).toContain("decode failure-details payload failed with");
	},
);
