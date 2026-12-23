import { expect } from "vitest";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { email } from "#test/email.ts";

const LINK = "https://app.test/confirm?token=secret-link";
const FAILED = "Resend could not deliver the email";

const REFUSED_FOR_GOOD = [
	[422, "validation_error"],
	[400, "validation_error"],
	[422, "missing_required_field"],
	[422, "invalid_attachment"],
] as const;

email.it(
	"an email that Resend refuses for good is tried once, and its failure gives the reason without the recipient or the link",
	[],
	function* ({ enqueue, failedOutputs, loggedFailures, logs, resendAnswers, resendStatuses, startWorker, timePasses, untilIdle }) {
		yield* startWorker();
		const sent: { readonly failure: string; readonly id: string; readonly status: number }[] = [];
		for (const [status, type] of REFUSED_FOR_GOOD) {
			yield* resendAnswers(status, type);
			sent.push({ failure: `${FAILED}: ${status} ${type}`, id: yield* enqueue("Confirm", LINK), status });
			yield* answered(untilIdle());
		}
		yield* timePasses("1 hour");

		yield* outcomes(sent.map(({ failure, id, status }) => [failure, () => resendStatuses(id), [status]] as const));
		yield* outcomes([
			[
				"stored failures",
				() => failedOutputs(),
				Object.fromEntries(sent.map(({ failure, id }) => [id, { _tag: "PermanentFailure", message: failure }])),
			],
			["logged failures", () => loggedFailures(), sent.map(({ failure }) => [failure])],
			["recipient in the log", () => logs(), expect.not.stringContaining("alice@example.test")],
			["link in the log", () => logs(), expect.not.stringContaining("secret-link")],
		]);
	},
);

const PUT_RIGHT_LATER = [
	[422, "invalid_from_address", `${FAILED}: 422 invalid_from_address`],
	[422, "return_path_unavailable", `${FAILED}: 422 return_path_unavailable`],
	[401, "validation_error", `${FAILED}: 401 validation_error`],
	[403, "validation_error", `${FAILED}: 403 validation_error`],
	[503, "service_unavailable", `${FAILED}: 503 service_unavailable`],
	[400, "alice@example.test refused", `${FAILED}: 400`],
] as const;

email.it(
	"an email that fails on something people can put right goes out on its retry, and the log gives the reason without the recipient",
	[],
	function* ({ enqueue, loggedFailures, logs, resendAnswers, resendDropsTheConnection, resendStatuses, startWorker, timePasses, untilIdle }) {
		yield* startWorker();
		const sent: { readonly failure: string; readonly id: string; readonly status: number }[] = [];
		for (const [status, type, failure] of PUT_RIGHT_LATER) {
			yield* resendAnswers(status, type);
			sent.push({ failure, id: yield* enqueue("Confirm", LINK), status });
			yield* answered(untilIdle());
		}
		yield* resendDropsTheConnection();
		const dropped = yield* enqueue("Confirm", LINK);
		yield* answered(untilIdle());
		yield* timePasses("1 minute");

		yield* outcomes(sent.map(({ failure, id, status }) => [failure, () => resendStatuses(id), [status, 200]] as const));
		yield* outcomes([
			["dropped connection", () => resendStatuses(dropped), ["unanswered", 200]],
			["logged failures", () => loggedFailures(), [...sent.map(({ failure }) => [failure]), [`${FAILED}: application_error`]]],
			["recipient in the log", () => logs(), expect.not.stringContaining("alice@example.test")],
		]);
	},
);
