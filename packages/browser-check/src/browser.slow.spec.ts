import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { aliceCredentialsSet, browser } from "#test/browser.ts";

browser.it(
	"a check signs in as alice, finds her name on each page behind the hidden menu that also holds it, and saves a screenshot of each page",
	[aliceCredentialsSet()],
	function* ({ checks, outcome, pagesVisited, screenshots, signIns, smokeChecks }) {
		yield* checks("--page", "/", "--page", "/notes", "--text", "Alice");

		yield* outcomes([
			["outcome", () => outcome(), "passed"],
			["sign-ins", () => signIns(), ["alice@example.com with password alice-password"]],
			["pages the app served", () => pagesVisited(), ["/", "/notes"]],
			["smoke checks", () => smokeChecks(), ["smoke passed (the app/)", "smoke passed (the app/notes)"]],
			["screenshots", () => screenshots(), ["1.png: a PNG image", "2.png: a PNG image"]],
		]);
	},
);

browser.it(
	"a second page that answers 404 fails the check, and only screenshots of this run are left after a longer run before it",
	[],
	function* ({ checks, outcome, screenshots }) {
		yield* checks("--page", "/", "--page", "/notes");

		yield* checks("--page", "/notes", "--page", "/missing");

		yield* outcomes([
			["outcome", () => outcome(), "failed: Error: Page the app/missing returned HTTP 404."],
			["screenshots", () => screenshots(), ["1.png: a PNG image"]],
		]);
	},
);

browser.it("text that only the hidden menu holds fails the check, and its page gets no screenshot", [], function* ({ checks, outcome, screenshots }) {
	yield* checks("--text", "Settings");

	yield* outcomes([
		["outcome", () => outcome(), "failed: TimeoutError: locator.waitFor: Timeout 5000ms exceeded."],
		["screenshots", () => screenshots(), []],
	]);
});

browser.it(
	"an address typed without http is refused before a browser opens, with what the check expects",
	[],
	function* ({ checksAddress, outcome }) {
		yield* checksAddress("localhost:3000");

		expect(yield* outcome()).toBe("failed: Invalid --url: expected an absolute HTTP(S) URL.");
	},
);
