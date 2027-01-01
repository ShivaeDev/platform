import { Effect } from "effect";
import { expect } from "vitest";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { errorsStory, withoutMail } from "#test/errorsStory.ts";

const PAGE = "http://127.0.0.1:5173/admin/errors";
const JAMMED = {
	happened: "3 times",
	reason: "Error: the printer is jammed: password=<redacted>",
	what: "invoices.print: Invoice not printed",
};
const UNFIT = { happened: "once", reason: expect.stringContaining('["on"]'), what: "invoices.due: RPC defect" };

errorsStory.it(
	"Ada, who owns the app, hears of a failure once by mail, reads how often it happened and why, and hears of it again when it comes back after the repair",
	[],
	function* ({ cards, clicks, frames, timePasses, mails, opens, prints, text, untilUpToDate }) {
		yield* prints();
		yield* prints();
		yield* prints();
		yield* timePasses(4);
		const early = yield* mails();
		yield* timePasses(1);
		yield* timePasses(5);
		const sent = yield* mails();
		yield* opens("Ada");
		yield* outcomes([
			["the page", () => cards(), [JAMMED]],
			["where it happened", () => frames(), expect.arrayContaining([expect.stringMatching(/Invoices\.ts:\d+:\d+/u)])],
			["the paths of libraries", () => frames(), expect.not.arrayContaining([expect.stringContaining("node_modules")])],
			["mails before five minutes are over", early, []],
			[
				"the mails",
				sent,
				[{ html: expect.stringContaining(PAGE), subject: "New error in 127.0.0.1:5173", text: expect.stringContaining(PAGE), to: "ada@app.test" }],
			],
			["what the mail names", sent[0]?.text, expect.stringContaining("- invoices.print: Invoice not printed")],
			["the reason in the mail", JSON.stringify(sent), expect.not.stringMatching(/jammed|printer|Miller/u)],
		]);

		yield* clicks("Repaired: invoices.print");
		expect(yield* text()).toContain("No errors.");

		yield* prints();
		yield* timePasses(5);
		yield* untilUpToDate();
		yield* outcomes([
			["the page", () => cards(), [{ ...JAMMED, happened: "once" }]],
			["mails", () => mails(), [...sent, ...sent]],
		]);
	},
);

withoutMail.it("the owner reads what failed, and nothing is sent", [], function* ({ asksWhenDue, cards, timePasses, mails, opens, prints, text }) {
	yield* prints();
	yield* timePasses(5);
	yield* asksWhenDue();
	yield* timePasses(5);
	yield* opens("Ada");
	yield* outcomes([
		["the page", () => cards(), [UNFIT, { ...JAMMED, happened: "once" }]],
		["what the page says", () => text(), expect.not.stringMatching(/Miller|Invalid Date/u)],
		["mails", () => mails(), []],
	]);
});

errorsStory.it(
	"Ada gets another mail when the overloaded assistant runs out of credit, and when an error returns after a quiet week, but none while it goes on",
	[],
	function* ({ asksForReminder, mails, timePasses }) {
		const mailed = Effect.map(mails(), ({ length }) => length);
		yield* asksForReminder("is overloaded");
		yield* timePasses(5);
		const overloaded = yield* mailed;
		yield* asksForReminder("has no credit left");
		yield* timePasses(5);
		const worse = yield* mailed;
		yield* timePasses(3, "days");
		yield* asksForReminder("has no credit left");
		yield* timePasses(5);
		const goesOn = yield* mailed;
		yield* timePasses(8, "days");
		yield* asksForReminder("has no credit left");
		yield* timePasses(5);

		yield* outcomes([
			["mails while it is overloaded", overloaded, 1],
			["mails once the credit is used up", worse, 2],
			["mails while that goes on", goesOn, 2],
			["mails when it returns", () => mailed, 3],
		]);
	},
);

errorsStory.it(
	"news of an error waits while the mail service is away, and Ada gets it once it is back",
	[],
	function* ({ mailServiceIsAway, mails, prints, timePasses }) {
		const itIsBack = yield* mailServiceIsAway();
		yield* prints();
		const tried = yield* answered(timePasses(6));
		const early = yield* mails();

		yield* itIsBack;
		yield* timePasses(60);

		yield* outcomes([
			["the first try", tried, "failed with jobs crashed"],
			["mails while it is away", early, []],
			["mails once it is back", () => mails(), [{ to: "ada@app.test" }]],
		]);
	},
);

errorsStory.it(
	"whatever a stranger's browser reports is one error, and a mail names only what no mail has named before",
	[],
	function* ({ cards, mails, opens, prints, strangerReports, timePasses }) {
		yield* prints();
		yield* timePasses(5);
		yield* strangerReports("one text");
		yield* strangerReports("another text");
		yield* timePasses(5);
		yield* opens("Ada");
		yield* outcomes([
			[
				"the page",
				() => cards(),
				[
					{ happened: "2 times", reason: expect.stringContaining("another text"), what: "Browser error" },
					{ ...JAMMED, happened: "once" },
				],
			],
			["the second mail", () => Effect.map(mails(), ([, second]) => second?.text), expect.not.stringContaining("Invoice")],
		]);
	},
);

errorsStory.it(
	"for a query that PostgreSQL refuses, the page says what is wrong, in which query, and on which line of the app",
	[],
	function* ({ asksForOverdue, cards, frames, opens }) {
		yield* asksForOverdue();
		yield* opens("Ada");
		yield* outcomes([
			[
				"the page",
				() => cards(),
				[
					{
						happened: "once",
						reason: 'Error: column "custommer" does not exist\nin: select custommer from app_errors',
						what: "invoices.overdue: RPC defect",
					},
				],
			],
			["where it happened", () => frames(), expect.arrayContaining([expect.stringMatching(/Invoices\.ts:\d+:\d+/u)])],
		]);
	},
);
