import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { drawnBy } from "#test/drawnBy.ts";
import { feedbackStory, pageFailsWith, withoutMail } from "#test/feedbackStory.ts";

const WORDS = "The date is wrong";

feedbackStory.it(
	"bob reads what goes along with his feedback, sends it and is thanked; ada gets a mail that she can answer with Reply and finds it in the inbox until his account is deleted, and what he had open or typed is in none of it",
	[],
	function* ({ cards, clicks, deletesAccount, goesTo, mails, opens, text, untilUpToDate, writes }) {
		yield* opens("bob", "/");
		yield* goesTo("/notes/secret-lawyer");
		yield* clicks("Rename");
		yield* clicks("Send feedback");
		const announced = yield* text();
		yield* writes(WORDS);
		yield* clicks("Send");
		const thanked = yield* text();

		const sent = yield* mails();
		yield* opens("ada", "/admin/feedback");
		const kept = yield* cards("Feedback received");
		yield* outcomes([
			["what bob reads before he sends", announced, expect.stringContaining("PageThe one you are onBeforeYour last steps in the app")],
			["what bob reads after it", thanked, expect.stringContaining("Thank you. Your words have arrived.")],
			[
				"the inbox",
				kept,
				[
					{
						// The page of a test run lives as long as its worker, so the steps of earlier stories can come first.
						"Before": expect.stringMatching(/(?:^|, )\/, \/notes\/[$:]noteId, notes\.rename$/u),
						"From": "bob@app.test",
						"from": "bob",
						"Page": expect.stringMatching(/^\/notes\/[$:]noteId$/u),
						"quoted": `You wrote:\r\n> ${WORDS}`,
						"text": WORDS,
					},
				],
			],
			[
				"the mails",
				sent,
				[
					{
						html: expect.stringContaining(WORDS),
						replyTo: "bob@app.test",
						subject: "Feedback from bob",
						text: expect.stringContaining("/admin/feedback"),
						to: "ada@app.test",
					},
				],
			],
			["everything that left bob's page", JSON.stringify([kept, sent]), expect.not.stringMatching(/secret-lawyer|Divorce/u)],
		]);

		yield* deletesAccount("bob");
		yield* goesTo("/admin/errors");
		yield* goesTo("/admin/feedback");
		yield* untilUpToDate();
		expect(yield* text()).toContain("No open feedback.");
	},
);

feedbackStory.it(
	"what a guest and bob write is in ada's inbox until she marks it as done, and only bob's words bring her a mail",
	[],
	function* ({ cards, clicks, guestSays, mails, opens, says, text }) {
		yield* guestSays("Nice demo");
		yield* says("bob", WORDS);

		yield* opens("ada", "/admin/feedback");
		yield* outcomes([
			["the inbox", () => cards("Feedback received"), [expect.objectContaining({ text: WORDS }), expect.objectContaining({ text: "Nice demo" })]],
			["the mails", () => mails(), [expect.objectContaining({ subject: "Feedback from bob" })]],
		]);

		yield* clicks("Done: bob");
		expect(yield* cards("Feedback received")).toMatchObject([{ text: "Nice demo" }]);
		yield* clicks("Done: Guest");
		expect(yield* text()).toContain("No open feedback.");
	},
);

feedbackStory.it(
	"when a page breaks, bob writes on the crash screen what he did, and ada reads it beside that error",
	[pageFailsWith("the page is torn")],
	function* ({ cards, clicks, errorRecorded, opens, text, writes }) {
		yield* opens("bob", "/torn/1");
		yield* errorRecorded();
		const announced = yield* text();
		yield* writes("I only opened it");
		yield* clicks("Send");
		expect(yield* text()).toContain("Thank you.");

		yield* opens("ada", "/admin/errors");
		yield* outcomes([
			["what bob reads before he sends", announced, expect.stringContaining("ErrorWhich one broke this page")],
			["the errors page", () => text(), expect.stringContaining("the page is torn")],
			[
				"what people wrote about it",
				() => cards("What people wrote about it"),
				[{ from: "bob", Page: expect.stringMatching(/^\/torn\/[$:]noteId$/u), text: "I only opened it" }],
			],
		]);
	},
);

feedbackStory.it(
	"when the server fails to answer a page, bob's words stand beside the server's error and beside no other",
	[],
	function* ({ cards, clicks, errorRecorded, opens, writes }) {
		yield* opens("bob", "/torn/1");
		yield* errorRecorded();
		yield* opens("bob", "/archive/1");
		yield* errorRecorded();
		yield* writes("I looked for my old note");
		yield* clicks("Send");

		yield* opens("ada", "/admin/errors");
		expect(yield* cards("What people wrote about it")).toMatchObject([
			{ Page: expect.stringMatching(/^\/archive\/[$:]noteId$/u), text: "I looked for my old note" },
		]);
	},
);

feedbackStory.it(
	"bob, who presses a button again and again that does nothing, is asked once whether something is broken; one that reacts brings no question",
	[],
	function* ({ clicks, opens, presses, text }) {
		yield* opens("bob", "/notes/1");
		yield* presses("Star", 5);
		const reacting = yield* text();

		yield* presses("Print", 4);
		const dead = yield* text();
		yield* clicks("Tell us");
		const answered = yield* text();
		yield* clicks("Close");
		const closed = yield* text();
		yield* presses("Print", 4);

		yield* outcomes([
			["after the button that reacts", reacting, expect.not.stringContaining("Is something not working?")],
			["after the dead button", dead, expect.stringContaining("Is something not working?")],
			["after his yes", answered, expect.stringContaining("What works, what gets in the way, what is missing?")],
			["after he closed it", closed, expect.not.stringContaining("What works, what gets in the way, what is missing?")],
			["after more presses", () => text(), expect.not.stringContaining("Is something not working?")],
		]);
	},
);

withoutMail.it(
	"an app without mail keeps what bob says, refuses his sixth message in an hour, and never shows him the inbox",
	[],
	function* ({ cards, opens, readsInbox, says }) {
		for (const text of ["one", "two", "three", "four", "five"]) {
			yield* says("bob", text);
		}
		const sixth = yield* says("bob", "six");

		yield* opens("ada", "/admin/feedback");
		yield* outcomes([
			["the sixth", sixth, "failed with too many requests"],
			["the inbox", () => cards("Feedback received"), ["five", "four", "three", "two", "one"].map((text) => ({ text }))],
			["bob reads the inbox", () => readsInbox("bob"), "failed with forbidden"],
		]);
	},
);

feedbackStory.it.runIf({ configured: drawnBy === "effect-ui", requirement: "the page of Effect UI" })(
	"bob, who hears the page, stays beside the thanks on a crash screen, comes back to the page after a question that opened by itself, and reads what is missing",
	[pageFailsWith("the page is torn")],
	function* ({ clicks, focused, opens, presses, text, writes }) {
		yield* opens("bob", "/torn/1");
		yield* clicks("Send");
		const missing = yield* text();
		yield* writes("I only opened it");
		yield* clicks("Send");
		const thanked = yield* focused();
		yield* opens("bob", "/notes/1");
		yield* presses("Print", 4);
		yield* clicks("Tell us");
		yield* clicks("Close");

		yield* outcomes([
			["without words", missing, expect.stringContaining("Write a few words")],
			["after Send", thanked, "Tell us what happened"],
			["after the question", () => focused(), "A noteRenameStar0 starsPrintSend feedback"],
		]);
	},
);
