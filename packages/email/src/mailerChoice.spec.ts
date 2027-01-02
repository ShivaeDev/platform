import { expect } from "vitest";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { email } from "#test/email.ts";
import { withoutMailAccount, withoutResendKey } from "#test/traits.ts";

const PATH = "/reset?token=secret-link";
const LINK = `https://app.test${PATH}`;

const HELP = "Read the <help>: https://app.test/help?from=mail&about=links";

email.it(
	"a developer without a Resend key reads each email in the terminal with a link that opens, and the log never shows it",
	[withoutResendKey("development")],
	function* ({ delivered, enqueue, logs, startWorker, terminal, untilIdle }) {
		const id = yield* enqueue("Reset", PATH);

		const startup = yield* startWorker();
		yield* untilIdle();

		yield* outcomes([
			["startup", startup, "started"],
			[
				"terminal",
				() => terminal(),
				[
					`Email to alice@example.test from App <app@example.test> (idempotency key ${id})`,
					"Subject: Reset your account",
					"",
					"Welcome <back>",
					"Al & Bo wrote:",
					"Dear Alice,",
					"you have an account.",
					"",
					`Reset: ${LINK}`,
					"",
					HELP,
				].join("\n"),
			],
			["link in the log", () => logs(), expect.not.stringContaining("secret-link")],
			["sent to Resend", () => delivered(), []],
		]);
	},
);

email.it(
	"a process without NODE_ENV counts as a deployment: without a Resend key, a sender or its own address its worker does not start and shows no link",
	[withoutResendKey()],
	function* ({ delivered, enqueue, logs, startMailerWithout, startWorker, terminal }) {
		yield* enqueue("Reset", PATH);

		yield* outcomes([
			["startup", () => startWorker(), expect.stringMatching(/^configuration failed: .*RESEND_API_KEY/su)],
			["the mailer without a sender", () => startMailerWithout("EMAIL_FROM"), expect.stringMatching(/^configuration failed: .*EMAIL_FROM/su)],
			[
				"the mailer without the app's address",
				() => startMailerWithout("PUBLIC_URL"),
				expect.stringMatching(/^configuration failed: .*PUBLIC_URL/su),
			],
			["terminal", () => terminal(), ""],
			["link in the log", () => logs(), expect.not.stringContaining("secret-link")],
			["sent to Resend", () => delivered(), []],
		]);
	},
);

email.it(
	"an app that went online without a mail account runs its worker, and its owner reads on the failed email what to set, without the link",
	[withoutMailAccount],
	function* ({ enqueue, failedOutputs, logs, startWorker, terminal, untilIdle }) {
		const id = yield* enqueue("Reset", PATH);

		const startup = yield* startWorker();
		yield* answered(untilIdle());

		yield* outcomes([
			["startup", startup, "started"],
			[
				"failed email",
				() => failedOutputs(),
				{
					[id]: expect.objectContaining({ message: expect.stringContaining("Set RESEND_API_KEY and EMAIL_FROM on the service that runs its jobs") }),
				},
			],
			["link in the log", () => logs(), expect.not.stringContaining("secret-link")],
			["terminal", () => terminal(), ""],
		]);
	},
);
