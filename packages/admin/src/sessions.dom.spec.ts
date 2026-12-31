import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { browserTimeElement } from "#test/browserTime.ts";
import { bobSignedInLongAgo, pageOpen, peopleStory, signedInToo } from "#test/peopleStory.ts";

const BERLIN = "Europe/Berlin";
const GUESTS = Array.from({ length: 17 }, (_, index) => `Guest${String(index + 1).padStart(2, "0")}`);

peopleStory.it(
	"Ada reads who is signed in with her own session marked, cancels with Escape, is back on the button she pressed, and then ends Bob's session",
	[bobSignedInLongAgo, pageOpen("Ada", "sessions")],
	function* ({ asksToEnd, confirms, focused, names, pressesEscape, question, readsUsers, seesSession }) {
		yield* outcomes([
			["her own session", () => seesSession("Ada", "Ada"), expect.objectContaining({ email: "ada@app.test", mark: "Your current session" })],
			[
				"Bob's session",
				() => seesSession("Ada", "Bob"),
				{
					email: "bob@app.test",
					mark: "not marked",
					times: ["2026-01-01T12:00:00.000Z", "2026-01-02T12:00:00.000Z", "2100-01-01T12:00:00.000Z"].map((time) => browserTimeElement(time, BERLIN)),
				},
			],
		]);

		yield* asksToEnd("Ada", "Bob");
		expect(yield* question("Ada")).toMatch(/^End the session for bob@app\.test\?(?!.*signs you out)/u);
		yield* pressesEscape("Ada");
		yield* outcomes([
			["the question", () => question("Ada"), "no question"],
			["the focus", () => focused("Ada"), "Revoke session for bob@app.test"],
			["Bob's request", () => readsUsers("Bob"), "forbidden"],
		]);

		yield* asksToEnd("Ada", "Bob");
		yield* confirms("Ada", "revoke");
		yield* outcomes([
			["people signed in", () => Effect.map(names("Ada"), (who) => who.toSorted()), ["Ada", "Audrey", "Otto"]],
			["Bob's request after", () => readsUsers("Bob"), "unauthorized"],
		]);
	},
);

peopleStory.it(
	"Ada is warned that ending her own session signs her out, and it does",
	[pageOpen("Ada", "sessions")],
	function* ({ asksToEnd, confirms, heading, question, readsUsers }) {
		yield* asksToEnd("Ada", "Ada");
		expect(yield* question("Ada")).toBe("End the session for ada@app.test? This signs you out.");

		yield* confirms("Ada", "revoke");

		yield* outcomes([
			["her screen", () => heading("Ada"), expect.stringMatching(/^(?:Home without admin|Sign in)$/u)],
			["her next request", () => readsUsers("Ada"), "unauthorized"],
		]);
	},
);

peopleStory.it(
	"Ada ends the only session on the last page, sees that none is left there, and goes back to the first",
	[bobSignedInLongAgo, signedInToo(GUESTS), pageOpen("Ada", "sessions")],
	function* ({ asksToEnd, clicks, confirms, names, text }) {
		const firstPage = yield* names("Ada");
		yield* clicks("Ada", "Next sessions");
		expect(yield* names("Ada")).toStrictEqual(["Bob"]);

		yield* asksToEnd("Ada", "Bob");
		yield* confirms("Ada", "revoke");
		expect(yield* text("Ada")).toContain("No signed-in sessions.");

		yield* clicks("Ada", "Previous sessions");
		expect(yield* names("Ada")).toStrictEqual(firstPage);
	},
);

peopleStory.it(
	"when Bob signs out before Ada confirms ending his session, she is told that it failed, and he is gone from her page",
	[pageOpen("Ada", "sessions")],
	function* ({ alert, asksToEnd, confirms, names, signsOut, untilUpToDate }) {
		yield* asksToEnd("Ada", "Bob");
		yield* signsOut("Bob");
		yield* confirms("Ada", "revoke");
		expect(yield* alert("Ada")).toBe("Could not revoke the session. Refresh and try again.");

		yield* untilUpToDate("Ada");
		expect(yield* names("Ada")).not.toContain("Bob");
	},
);
