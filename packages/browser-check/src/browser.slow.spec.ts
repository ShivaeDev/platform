import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { alicePasswordSet, browser } from "#test/browser.ts";

browser.it(
	"a check signs in as alice once, finds her name on each page behind the hidden menu that also holds it, and saves each whole page as a phone and as a computer show it, and the end of a long one on the phone",
	[alicePasswordSet()],
	function* ({ checks, outcome, pictures, signIns }) {
		yield* checks("--as", "alice@example.com", "--page", "/", "--page", "/notes", "--text", "Alice");

		yield* outcomes([
			["outcome", () => outcome(), "passed"],
			["sign-ins", () => signIns(), ["alice@example.com with password alice-password"]],
			[
				"pictures",
				() => pictures(),
				[
					"home-alice-computer.png: 2880x1800",
					"home-alice-phone.png: 780x1688",
					"notes-alice-computer.png: 2880x4000",
					"notes-alice-phone-scrolled.png: 780x1688",
					"notes-alice-phone.png: 780x4000",
				],
			],
		]);
	},
);

browser.it("an app that still shows its outline is photographed once its notes are there", [], function* ({ checks, pictures }) {
	yield* checks("--page", "/slow");

	expect(yield* pictures()).toContain("slow-computer.png: 2880x4000");
});

browser.it(
	"after the notes got a new heading, a comparison with the run before names the notes alone, though another page shows the time",
	[],
	function* ({ changesTheHeadingOfNotes, checks, pictures, verdicts }) {
		yield* checks("--page", "/clock", "--page", "/notes", "--size", "800x600");
		yield* changesTheHeadingOfNotes("Shared notes");

		yield* checks("--page", "/clock", "--page", "/notes", "--size", "800x600", "--against", ".browser-check");

		yield* outcomes([
			["verdicts", () => verdicts(), ["clock-800x600 is the same", "notes-800x600 differs", "notes-800x600-scrolled is the same"]],
			[
				"pictures",
				() => pictures(),
				[
					"clock-800x600.png: 1600x1200",
					"notes-800x600-difference.png: 1600x1200",
					"notes-800x600-scrolled.png: 1600x1200",
					"notes-800x600.png: 1600x1200",
				],
			],
		]);
	},
);

browser.it(
	"a second page that answers 404 fails the check, and only pictures of this run are left after a longer run before it",
	[],
	function* ({ checks, outcome, pictures }) {
		yield* checks("--page", "/", "--page", "/notes", "--size", "800x600");

		yield* checks("--page", "/", "--page", "/missing", "--size", "800x600");

		yield* outcomes([
			["outcome", () => outcome(), "failed: Page the app/missing returned HTTP 404."],
			["pictures", () => pictures(), ["home-800x600.png: 1600x1200"]],
		]);
	},
);

browser.it("text that only the hidden menu holds fails the check, and its page gets no picture", [], function* ({ checks, outcome, pictures }) {
	yield* checks("--text", "Settings", "--size", "800x600");

	yield* outcomes([
		["outcome", () => outcome(), 'failed: Page the app/ does not show the text "Settings".'],
		["pictures", () => pictures(), []],
	]);
});

browser.it(
	"when a script threw and left its page empty, the check says what it threw beside the text that is missing",
	[],
	function* ({ checks, errors, outcome }) {
		yield* checks("--page", "/throws", "--text", "Alice", "--size", "800x600");

		yield* outcomes([
			["outcome", () => outcome(), 'failed: Page the app/throws does not show the text "Alice".'],
			["errors", () => errors(), ["the app/throws (800x600) threw: Uncaught failure"]],
		]);
	},
);

browser.it(
	"an address typed without http is refused with what the check expects, and the pictures of the run before stay",
	[],
	function* ({ checks, checksAddress, outcome, pictures }) {
		yield* checks("--size", "800x600");

		yield* checksAddress("localhost:3000");

		yield* outcomes([
			["outcome", () => outcome(), "failed: Invalid --url: expected an absolute HTTP(S) URL."],
			["pictures", () => pictures(), ["home-800x600.png: 1600x1200"]],
		]);
	},
);

browser.it("an app that is still starting is waited for", [], function* ({ checksTheStartingApp, outcome }) {
	yield* checksTheStartingApp();

	expect(yield* outcome()).toBe("passed");
});

browser.it("whoever forgot to start the app is told to start it", [], function* ({ checksTheStoppedApp, outcome }) {
	yield* checksTheStoppedApp();

	expect(yield* outcome()).toBe("failed: Your app does not answer. Start it with pnpm dev, or name its address with --url.");
});
