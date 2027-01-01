import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { appRunning, mailApp, mailboxFull, mailFailedEarlier, postOfficeClosed, reportStuck, websiteRunning } from "#test/mailApp.ts";

mailApp.it(
	"running until idle delivers Ada's mail on its retry and fails with Bob's, which failed for good, but not with Cleo's, which failed before",
	[mailboxFull("Ada", 1), mailboxFull("Bob", 2), mailboxFull("Cleo", 2), appRunning("the story's clock"), mailFailedEarlier("Cleo")],
	function* ({ inbox, sendMail, untilIdle }) {
		yield* sendMail("Ada");
		yield* sendMail("Bob");
		const crashed = yield* Effect.flip(untilIdle());

		yield* outcomes([
			["inbox", () => inbox(), ["Ada"]],
			["the failure", crashed.message, "A job in mail failed for good: Bob's mailbox is full"],
		]);
	},
);

mailApp.it(
	"running until idle fails once with the mail that waits for its retry and tells it, so an empty inbox has its reason",
	[mailboxFull("Ada", 1), appRunning("the story's clock", "after their delay")],
	function* ({ inbox, sendMail, story, untilIdle }) {
		yield* sendMail("Ada");
		const crashed = yield* Effect.flip(untilIdle());

		yield* outcomes([
			["inbox", () => inbox(), []],
			["the failure", crashed.message, "A job in mail failed and waits for its retry: Ada's mailbox is full"],
		]);
		expect(story.lines).toContain("a job in mail failed and waits for its retry: Ada's mailbox is full");
		yield* untilIdle();
	},
);

mailApp.it(
	"when Ada's mail fails before three minutes pass, they still pass: the wait fails with it, and the retry has delivered it",
	[mailboxFull("Ada", 1), appRunning("the story's clock", "after their delay")],
	function* ({ inbox, sendMail, timePasses }) {
		yield* sendMail("Ada");
		const crashed = yield* Effect.flip(timePasses("3 minutes"));

		yield* outcomes([
			["inbox", () => inbox(), ["Ada"]],
			["the failure", crashed.message, "A job in mail failed and waits for its retry: Ada's mailbox is full"],
		]);
	},
);

mailApp.it(
	"mail that the worker itself puts off until tomorrow is no failure when it runs until idle",
	[postOfficeClosed("Ada"), appRunning("the story's clock")],
	function* ({ inbox, sendMail, timePasses, untilIdle }) {
		yield* sendMail("Ada");
		yield* untilIdle();

		expect(yield* inbox()).toStrictEqual([]);

		yield* timePasses("1 day");
		expect(yield* inbox()).toStrictEqual(["Ada"]);
	},
);

mailApp.it(
	"a stuck report leaves the mail queue free to run until idle, and is written on its next attempt once its fifteen minutes are over",
	[appRunning("the story's clock"), reportStuck("sales")],
	function* ({ inbox, moveClock, reports, sendMail, untilIdle, untilMailIsIdle }) {
		yield* sendMail("Ada");
		yield* untilMailIsIdle();

		yield* outcomes([
			["inbox", () => inbox(), ["Ada"]],
			["reports", () => reports(), []],
		]);

		yield* moveClock("16 minutes");
		yield* untilIdle();

		expect(yield* reports()).toStrictEqual(["sales"]);
	},
);

mailApp.it(
	"tomorrow's mail to Ada keeps nobody waiting today and is delivered when a day passes",
	[appRunning("the story's clock")],
	function* ({ inbox, sendMail, timePasses, untilIdle }) {
		yield* sendMail("Ada", 86_400);
		yield* untilIdle();

		expect(yield* inbox()).toStrictEqual([]);

		yield* timePasses("1 day");

		expect(yield* inbox()).toStrictEqual(["Ada"]);
	},
);

mailApp.it(
	"when a day passes for a website whose jobs a worker does, the worker has delivered the mail for tomorrow, and a crash there is told",
	[mailboxFull("Bob", 1), appRunning("the story's clock", "after their delay"), websiteRunning],
	function* ({ inbox, sendMail, timePassesForWebsite }) {
		yield* sendMail("Ada", 86_400);
		yield* timePassesForWebsite("1 day");
		const delivered = [...(yield* inbox())];
		yield* sendMail("Bob", 60);
		const crashed = yield* Effect.flip(timePassesForWebsite("1 minute"));

		yield* outcomes([
			["inbox", delivered, ["Ada"]],
			["the failure", crashed.message, "A job in mail failed and waits for its retry: Bob's mailbox is full"],
		]);
	},
);

mailApp.it(
	"a worker on real time runs until the mail is delivered that a website with its own jobs client sent",
	[appRunning("real time"), websiteRunning],
	function* ({ inbox, sendMailFromWebsite, untilIdle }) {
		yield* sendMailFromWebsite("Ada");
		yield* untilIdle();

		expect(yield* inbox()).toStrictEqual(["Ada"]);
	},
);
