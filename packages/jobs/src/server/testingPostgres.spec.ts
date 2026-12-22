import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { appRunning, mailApp, mailboxFull, mailFailedEarlier, reportStuck, websiteRunning } from "#test/mailApp.ts";

mailApp.it(
	"running until idle delivers Ada's mail on its retry and returns that Bob's failed for good, but not that Cleo's failed before",
	[mailboxFull("Ada", 1), mailboxFull("Bob", 2), mailboxFull("Cleo", 2), appRunning("the story's clock"), mailFailedEarlier("Cleo")],
	function* ({ failed, inbox, sendMail, untilIdle }) {
		expect(yield* failed()).toStrictEqual([{ failure: "Cleo's mailbox is full", queue: "mail" }]);

		yield* sendMail("Ada");
		yield* sendMail("Bob");
		yield* untilIdle();

		yield* outcomes([
			["inbox", () => inbox(), ["Ada"]],
			["failed", () => failed(), [{ failure: "Bob's mailbox is full", queue: "mail" }]],
		]);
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
	"a worker on real time runs until the mail is delivered that a website with its own jobs client sent",
	[appRunning("real time"), websiteRunning],
	function* ({ inbox, sendMailFromWebsite, untilIdle }) {
		yield* sendMailFromWebsite("Ada");
		yield* untilIdle();

		expect(yield* inbox()).toStrictEqual(["Ada"]);
	},
);
