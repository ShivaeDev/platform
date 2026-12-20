import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { email } from "#test/email.ts";
import { answers, unreachable } from "#test/traits.ts";

const LINK = "https://app.test/confirm?token=secret-link";
const FAILED = "Resend could not deliver the email";

email.it(
	"an email Resend refuses as invalid fails on its first attempt, and its log line and stored failure say 422 validation_error without the recipient or the link",
	[answers(422, "validation_error")],
	function* ({ enqueue, failedOutputs, loggedFailures, logs, providerRequests, startWorker, untilIdle }) {
		const id = yield* enqueue("Confirm", LINK);

		yield* startWorker();
		yield* untilIdle();

		yield* outcomes([
			["stored failures", () => failedOutputs(), [{ _tag: "PermanentFailure", message: `${FAILED}: 422 validation_error` }]],
			["requests to Resend", () => providerRequests(), [{ idempotencyKey: id, status: 422 }]],
			["recorded log failures", () => loggedFailures(), [[`${FAILED}: 422 validation_error`]]],
			["recipient in the logs", () => logs(), expect.not.stringContaining("alice@example.test")],
			["link in the logs", () => logs(), expect.not.stringContaining("secret-link")],
		]);
	},
);

for (const { answer, failure, trait } of [
	{ answer: "a bad API key", failure: `${FAILED}: 401 validation_error`, trait: answers(401, "validation_error") },
	{ answer: "an unverified domain", failure: `${FAILED}: 403 validation_error`, trait: answers(403, "validation_error") },
	{ answer: "a server error", failure: `${FAILED}: 503 service_unavailable`, trait: answers(503, "service_unavailable") },
	{ answer: "an error type that is free text", failure: `${FAILED}: 400`, trait: answers(400, "alice@example.test refused") },
	{ answer: "a dropped connection", failure: `${FAILED}: application_error`, trait: unreachable },
]) {
	email.it(
		`an email that meets ${answer} logs "${failure}" without the recipient and is delivered by its retry`,
		[trait],
		function* ({ enqueue, loggedFailures, logs, nextEmail, retry, startWorker, storedRetryPlan }) {
			const id = yield* enqueue("Confirm", LINK);
			yield* startWorker();
			yield* storedRetryPlan();

			yield* outcomes([
				["recorded log failures", () => loggedFailures(), [[failure]]],
				["recipient in the logs", () => logs(), expect.not.stringContaining("alice@example.test")],
			]);

			yield* retry();

			expect((yield* nextEmail()).idempotencyKey).toBe(id);
		},
	);
}
