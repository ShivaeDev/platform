import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { errorsStory, withoutMail } from "#test/errorsStory.ts";

const PAGE = "http://127.0.0.1:5173/admin/errors";
const JAMMED = {
	happened: "3 times",
	reason: expect.stringContaining("the printer is jammed: password=<redacted>"),
	what: "invoices.print: Invoice not printed",
};
const UNFIT = { happened: "once", reason: expect.stringContaining('["on"]'), what: "invoices.due: RPC defect" };

errorsStory.it(
	"Ada, who owns the app, hears of a failure once by mail, reads how often it happened and why, and hears of it again when it comes back after the repair",
	[],
	function* ({ cards, clicks, timePasses, mails, opens, prints, text, untilUpToDate }) {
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
