import { Effect } from "effect";
import { expect } from "vitest";
import { MissingEmailLink } from "@shivaedev/test-kits/email/link.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { email } from "#test/email.ts";
import { development, hostedWith, production, unavailable, unavailableTwice } from "#test/traits.ts";

for (const kind of ["Confirm", "Reset"] as const) {
	email.it(
		`the web producer's ${kind} email is rendered and delivered once with its job id`,
		[],
		function* ({ enqueue, startWorker, nextEmail, untilIdle, delivered }) {
			const url = "https://app.test/confirm?token=secret-link";
			const id = yield* enqueue(kind, url);
			expect(yield* delivered()).toStrictEqual([]);

			yield* startWorker();
			const received = yield* nextEmail();
			yield* untilIdle();

			expect(received).toStrictEqual({
				from: "App <app@example.test>",
				html: `<a href="${url}">${kind}</a>`,
				idempotencyKey: id,
				subject: `${kind} your account`,
				text: `${kind}: ${url}`,
				to: "alice@example.test",
			});
			expect(yield* delivered()).toStrictEqual([received]);
		},
	);
}

email.it("the inbox reads the one-time link delivered by the worker", [], function* ({ enqueue, startWorker, nextLink }) {
	yield* enqueue("Confirm", "https://app.test/confirm?token=secret-link");

	yield* startWorker();

	expect(yield* nextLink()).toBe("https://app.test/confirm?token=secret-link");
});

email.it("reading the link of an email without one fails with MissingEmailLink", [], function* ({ enqueue, startWorker, nextLink }) {
	yield* enqueue("Confirm", "app.test/confirm?token=secret-link");

	yield* startWorker();

	expect(yield* Effect.flip(nextLink())).toStrictEqual(new MissingEmailLink({ subject: "Confirm your account" }));
});

email.it(
	"successive failed sends back off further and keep the same idempotency key",
	[unavailableTwice],
	function* ({ enqueue, startWorker, storedRetryPlan, retry, nextEmail, providerRequests, untilIdle }) {
		const id = yield* enqueue("Confirm", "https://app.test/confirm?token=secret-link");
		yield* startWorker();
		const plan = yield* storedRetryPlan();
		expect(plan.secondsUntilRetry).toBeGreaterThan(25);
		expect(plan.secondsUntilRetry).toBeLessThanOrEqual(60);

		yield* retry();
		yield* untilIdle();
		const second = yield* storedRetryPlan();
		expect(second.secondsUntilRetry).toBeGreaterThan(55);
		expect(second.secondsUntilRetry).toBeLessThanOrEqual(120);

		yield* retry();
		const received = yield* nextEmail();
		yield* untilIdle();

		expect(received.idempotencyKey).toBe(id);
		expect(yield* providerRequests()).toStrictEqual([
			{ idempotencyKey: id, status: 500 },
			{ idempotencyKey: id, status: 500 },
			{ idempotencyKey: id, status: 200 },
		]);
	},
);

email.it(
	"an exhausted failure is recorded without its redacted link",
	[unavailable],
	function* ({ enqueue, startWorker, failedDiagnostics, logs, retry, untilIdle }) {
		yield* enqueue("Confirm", "https://app.test/confirm?token=secret-link");

		yield* startWorker();

		yield* untilIdle();
		for (let attempt = 0; attempt < 3; attempt += 1) {
			yield* retry();
			yield* untilIdle();
		}
		const diagnostics = yield* failedDiagnostics();
		expect(diagnostics).toContain("MailerError");
		expect(diagnostics).toContain("<redacted>");
		expect(diagnostics).not.toContain("secret-link");
		expect(yield* logs()).not.toContain("secret-link");
	},
);

email.it(
	"the development worker writes the rendered message with its openable link to the terminal instead of sending it",
	[development],
	function* ({ enqueue, startWorker, untilIdle, logs, terminal, delivered }) {
		const id = yield* enqueue("Reset", "https://app.test/reset?token=development-link");

		yield* startWorker();
		yield* untilIdle();

		yield* outcomes([
			[
				"terminal",
				terminal,
				expect.stringMatching(
					new RegExp(`${id}[\\s\\S]*Subject: Reset your account[\\s\\S]*Reset: https://app\\.test/reset\\?token=development-link`, "u"),
				),
			],
			["logs", logs, expect.not.stringContaining("development-link")],
			["delivered", delivered, []],
		]);
	},
);

email.it(
	"the log mailer under NODE_ENV=production writes only the redacted log record",
	[production],
	function* ({ enqueue, startWorker, untilIdle, logs, terminal }) {
		yield* enqueue("Reset", "https://app.test/reset?token=production-link");

		yield* startWorker();
		yield* untilIdle();

		yield* outcomes([
			["logs", logs, expect.stringMatching(/Reset your account.*https:\/\/app\.test\/reset\?token=<redacted>/u)],
			["terminal", terminal, expect.not.stringContaining("production-link")],
		]);
	},
);

for (const nodeEnvironment of [undefined, "staging"]) {
	email.it(
		`a worker with ${nodeEnvironment === undefined ? "no NODE_ENV" : `NODE_ENV=${nodeEnvironment}`} is a deployment: without RESEND_API_KEY it refuses to start and prints no link`,
		[hostedWith(nodeEnvironment)],
		function* ({ enqueue, workerStartup, logs, terminal, delivered }) {
			yield* enqueue("Reset", "https://app.test/reset?token=deployed-link");

			yield* outcomes([
				["startup", workerStartup, expect.stringMatching(/^configuration failed: .*RESEND_API_KEY/su)],
				["terminal", terminal, expect.not.stringContaining("deployed-link")],
				["logs", logs, expect.not.stringContaining("deployed-link")],
				["delivered", delivered, []],
			]);
		},
	);
}

email.it(
	"a worker under NODE_ENV=development, as pnpm dev starts it, picks the log mailer and prints the openable link",
	[hostedWith("development")],
	function* ({ enqueue, workerStartup, untilIdle, terminal, delivered }) {
		yield* enqueue("Reset", "https://app.test/reset?token=development-link");

		expect(yield* workerStartup()).toBe("started");
		yield* untilIdle();

		yield* outcomes([
			["terminal", terminal, expect.stringContaining("Reset: https://app.test/reset?token=development-link")],
			["delivered", delivered, []],
		]);
	},
);
