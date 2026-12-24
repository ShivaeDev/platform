import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { errorsStory } from "#test/errorsStory.ts";
import { rejection } from "#test/jobsReadouts.ts";
import { jobsStory, mailFails, secretMailFails, unfitMailFails } from "#test/jobsStory.ts";

const REFUSED = expect.any(String);
const JAMMED = {
	place: "invoices.print",
	reason: expect.stringContaining("the printer is jammed: password=<redacted>"),
	times: 2,
	what: "Invoice not printed",
};

const JOB = { attempt: 1, createdAt: expect.any(String), failedAt: expect.any(String), id: expect.any(String) };
const NEWEST = [
	{ ...JOB, failure: expect.objectContaining({ message: "Stored data of queue mail does not fit its Schema" }) },
	{ ...JOB, failure: { _tag: "WorkerRejected", message: rejection(7) } },
	{ ...JOB, failure: { _tag: "WorkerRejected", message: rejection(42) } },
];

errorsStory.it(
	"Ada's Claude reads the errors with their secrets masked; for Otto and Bob, who may not open the page, there is no such tool",
	[],
	function* ({ asksClaude, prints }) {
		yield* prints();
		yield* prints();
		const errors = [expect.objectContaining(JAMMED)];
		yield* outcomes([
			["Ada's Claude", () => asksClaude("Ada"), { answer: { errors }, tools: ["list_app_errors", "list_failed_jobs"] }],
			["Otto's Claude", () => asksClaude("Otto"), { refused: REFUSED, tools: ["list_failed_jobs"] }],
			["Bob's Claude", () => asksClaude("Bob"), { refused: REFUSED, tools: [] }],
		]);
	},
);

jobsStory.it(
	"Otto's Claude reads which jobs failed and why, and never what they were about; for Bob there is no such tool",
	[secretMailFails, mailFails(7), unfitMailFails],
	function* ({ asksClaude }) {
		const answer = yield* asksClaude("Otto");
		yield* outcomes([
			["Otto's Claude", answer, { answer: { queues: [{ failedCount: 3, newest: NEWEST, queue: "mail" }] }, tools: ["list_failed_jobs"] }],
			["the whole answer", JSON.stringify(answer), expect.not.stringMatching(/one-time|secret/u)],
			["Bob's Claude", () => asksClaude("Bob"), { refused: REFUSED, tools: [] }],
		]);
	},
);
