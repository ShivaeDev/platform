import { expect } from "vitest";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { atLeast, atMost } from "@shivaedev/test-story/server/outcomeMatchers.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { email } from "#test/email.ts";
import { throughResend } from "#test/traits.ts";

const PATH = "/confirm?token=secret-link";
const LINK = `https://app.test${PATH}`;
const RETRIES = 9;

email.it(
	"an email that the web process queues goes out as text and HTML with full links, once, by the worker, with its job id as key, the app's name and icon and a subject of one line, and the inbox reads its link",
	[throughResend],
	function* ({ delivered, enqueue, nextEmail, nextLink, startWorker, untilIdle }) {
		const id = yield* enqueue("Confirm", PATH);
		const beforeTheWorker = yield* delivered();
		yield* startWorker();
		const received = yield* nextEmail();
		yield* untilIdle();
		const afterwards = yield* delivered();

		yield* enqueue("Reset", PATH);
		const link = yield* nextLink();

		expect(received).toStrictEqual({
			from: "App <app@example.test>",
			html: expect.any(String),
			idempotencyKey: id,
			subject: "Confirm your account",
			text: `Welcome <back>\nAl & Bo wrote:\nDear Alice,\nyou have an account.\n\nConfirm: ${LINK}\n\nRead the <help>: https://app.test/help?from=mail&about=links`,
			to: "alice@example.test",
		});
		yield* outcomes([
			["the app's name", received.html, expect.stringContaining(">Salt &amp; Pepper</p>")],
			["its icon", received.html, expect.stringContaining('src="https://app.test/icon.png?size=192&amp;for=mail"')],
			["the heading", received.html, expect.stringContaining(">Welcome &lt;back&gt;</p>")],
			["who wrote", received.html, expect.stringContaining(">Al &amp; Bo</strong> wrote:</p>")],
			["the line break", received.html, expect.stringContaining(">Dear Alice,<br>you have an account.</p>")],
			["the button", received.html, expect.stringContaining(`href="${LINK}"`)],
			[
				"the small print",
				received.html,
				expect.stringMatching(/href="https:\/\/app\.test\/help\?from=mail&amp;about=links"[^>]*>Read the &lt;help&gt;</u),
			],
			["delivered before the worker starts", beforeTheWorker, []],
			["delivered once it is idle", afterwards, [received]],
			["the link in the next email", link, LINK],
		]);
	},
);

email.it(
	"while Resend is down an email is tried ten times over 8 to 17 minutes with one key, and its stored failure never shows the link",
	[],
	function* ({ enqueue, failedDiagnostics, logs, resendAnswers, resendStatuses, startWorker, storedRetryPlan, timePasses }) {
		yield* resendAnswers(500, "internal_server_error", { times: RETRIES + 1 });
		const id = yield* enqueue("Confirm", PATH);
		yield* startWorker();
		let waited = 0;
		for (let retry = 1; retry <= RETRIES; retry += 1) {
			const { secondsUntilRetry } = yield* storedRetryPlan(id);
			waited += secondsUntilRetry;
			yield* answered(timePasses(`${secondsUntilRetry + 1} seconds`));
		}

		const stored = yield* failedDiagnostics();
		yield* outcomes([
			["seconds from the first try to the last", waited, atLeast(8 * 60)],
			["the same seconds", waited, atMost(17.5 * 60)],
			["answers to the one key", () => resendStatuses(id), Array.from({ length: RETRIES + 1 }, () => 500)],
			["stored failure", stored, expect.stringMatching(/MailerError/u)],
			["link kept back", stored, expect.stringContaining("<redacted>")],
			["link in the stored failure", stored, expect.not.stringContaining("secret-link")],
			["link in the log", () => logs(), expect.not.stringContaining("secret-link")],
		]);
	},
);

email.it(
	"when Resend asks to slow down, each email goes out at the time it names and keeps all its retries",
	[],
	function* ({ enqueue, resendAnswers, resendStatuses, startWorker, storedRetryPlan, timePasses }) {
		yield* startWorker();
		yield* resendAnswers(429, "rate_limit_exceeded");
		const unnamed = yield* enqueue("Confirm", PATH);
		const soon = yield* storedRetryPlan(unnamed);
		yield* resendAnswers(429, "rate_limit_exceeded", { retryAfter: "3600" });
		const inAnHour = yield* enqueue("Confirm", PATH);
		const later = yield* storedRetryPlan(inAnHour);
		yield* resendAnswers(429, "rate_limit_exceeded", { retryAfter: "Sun, 01 Nov 2099 10:00:00 GMT" });
		const onDate = yield* enqueue("Confirm", PATH);
		const dated = yield* storedRetryPlan(onDate);

		yield* timePasses("1 second");
		const afterOneSecond = yield* resendStatuses(inAnHour);
		yield* timePasses("1 hour");

		yield* outcomes([
			["no time named", soon, { retryCount: 0, secondsUntilRetry: 1 }],
			["an hour named", later, { retryCount: 0, secondsUntilRetry: 3600 }],
			["a date named", dated, { at: "2099-11-01T10:00:00.000Z", retryCount: 0 }],
			["no time named, answers", () => resendStatuses(unnamed), [429, 200]],
			["an hour named, answers after a second", afterOneSecond, [429]],
			["an hour named, answers after the hour", () => resendStatuses(inAnHour), [429, 200]],
			["a date named, answers before it", () => resendStatuses(onDate), [429]],
		]);
	},
);
