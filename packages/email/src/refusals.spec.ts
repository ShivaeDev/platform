import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { email } from "#test/email.ts";
import { answers, unreachable } from "#test/traits.ts";

const LINK = "https://app.test/confirm?token=secret-link";
const FAILED = "Resend could not deliver the email";

for (const { answer, failure, trait } of [
	{ answer: "an invalid email", failure: `${FAILED}: 422 validation_error`, trait: answers(422, "validation_error") },
	{ answer: "invalid fields", failure: `${FAILED}: 400 validation_error`, trait: answers(400, "validation_error") },
	{ answer: "a missing field", failure: `${FAILED}: 422 missing_required_field`, trait: answers(422, "missing_required_field") },
	{ answer: "a broken attachment", failure: `${FAILED}: 422 invalid_attachment`, trait: answers(422, "invalid_attachment") },
]) {
	email.it(
		`an email Resend refuses for ${answer} fails on its first attempt, and its log line and stored failure say "${failure}" without the recipient or the link`,
		[trait],
		function* ({ enqueue, failedOutputs, loggedFailures, logs, providerRequests, startWorker, untilIdle }) {
			const id = yield* enqueue("Confirm", LINK);

			yield* startWorker();
			yield* untilIdle();

			yield* outcomes([
				["stored failures", () => failedOutputs(), [{ _tag: "PermanentFailure", message: failure }]],
				["requests to Resend", () => providerRequests(), [{ idempotencyKey: id, status: expect.any(Number) }]],
				["recorded log failures", () => loggedFailures(), [[failure]]],
				["recipient in the logs", () => logs(), expect.not.stringContaining("alice@example.test")],
				["link in the logs", () => logs(), expect.not.stringContaining("secret-link")],
			]);
		},
	);
}

for (const { answer, failure, trait } of [
	{
		answer: "a sender the application configured wrongly",
		failure: `${FAILED}: 422 invalid_from_address`,
		trait: answers(422, "invalid_from_address"),
	},
	{
		answer: "a domain not set up for its return path",
		failure: `${FAILED}: 422 return_path_unavailable`,
		trait: answers(422, "return_path_unavailable"),
	},
	{ answer: "a bad API key", failure: `${FAILED}: 401 validation_error`, trait: answers(401, "validation_error") },
	{ answer: "an unverified domain", failure: `${FAILED}: 403 validation_error`, trait: answers(403, "validation_error") },
	{ answer: "a server error", failure: `${FAILED}: 503 service_unavailable`, trait: answers(503, "service_unavailable") },
	{ answer: "an error type that is free text", failure: `${FAILED}: 400`, trait: answers(400, "alice@example.test refused") },
	{ answer: "a dropped connection", failure: `${FAILED}: application_error`, trait: unreachable },
]) {
	email.it(
		`an email that meets ${answer} logs "${failure}" without the recipient and is delivered by its retry`,
		[trait],
		function* ({ enqueue, loggedFailures, logs, nextEmail, startWorker, timePasses, untilIdle }) {
			const id = yield* enqueue("Confirm", LINK);
			yield* startWorker();
			yield* untilIdle();

			yield* outcomes([
				["recorded log failures", () => loggedFailures(), [[failure]]],
				["recipient in the logs", () => logs(), expect.not.stringContaining("alice@example.test")],
			]);

			yield* timePasses("1 minute");

			expect((yield* nextEmail()).idempotencyKey).toBe(id);
		},
	);
}
