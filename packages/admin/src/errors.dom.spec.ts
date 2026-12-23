import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { errorsStory, sendsNoMail } from "#test/errorsStory.ts";

const PAGE = "http://127.0.0.1:5173/admin/errors";
const JAMMED = {
	happened: "3 times",
	reason: expect.stringContaining("the printer is jammed: password=<redacted>"),
	what: "RPC defect in invoices.print",
};

errorsStory.it(
	"Ada, who owns the app, hears of a failure once by mail, reads how often it happened and why, and hears of it again when it comes back after the repair",
	[],
	function* ({ cards, clicks, fiveMinutesPass, mails, opens, prints, text, untilUpToDate }) {
		yield* prints();
		yield* prints();
		yield* prints();
		yield* fiveMinutesPass();
		yield* fiveMinutesPass();
		const sent = yield* mails();
		yield* opens("Ada");
		yield* outcomes([
			["the page", () => cards(), [JAMMED]],
			[
				"the mails",
				sent,
				[{ html: expect.stringContaining(PAGE), subject: "New error in 127.0.0.1:5173", text: expect.stringContaining(PAGE), to: "ada@app.test" }],
			],
			["what the mail names", sent[0]?.text, expect.stringContaining("- RPC defect (invoices.print)")],
			["the reason in the mail", JSON.stringify(sent), expect.not.stringMatching(/jammed|printer|Miller/u)],
		]);

		yield* clicks("Repaired: RPC defect");
		expect(yield* text()).toContain("No errors.");

		yield* prints();
		yield* fiveMinutesPass();
		yield* untilUpToDate();
		yield* outcomes([
			["the page", () => cards(), [{ ...JAMMED, happened: "once" }]],
			["mails", () => mails(), [...sent, ...sent]],
		]);
	},
);

errorsStory.it("an app without a mailer has the page and sends nothing", [sendsNoMail], function* ({ cards, fiveMinutesPass, mails, opens, prints }) {
	yield* prints();
	yield* fiveMinutesPass();
	yield* opens("Ada");
	yield* outcomes([
		["the page", () => cards(), [{ ...JAMMED, happened: "once" }]],
		["mails", () => mails(), []],
	]);
});

errorsStory.it("whatever a stranger's browser reports is one error", [], function* ({ cards, opens, strangerReports }) {
	yield* strangerReports("one text");
	yield* strangerReports("another text");
	yield* opens("Ada");
	yield* outcomes([["the page", () => cards(), [{ happened: "2 times", reason: expect.stringContaining("another text"), what: "Browser error" }]]]);
});
