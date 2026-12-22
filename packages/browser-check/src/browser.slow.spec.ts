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

for (const [name, args, reason, captures] of [
	[
		"a second page that answers 404",
		["--page", "/notes", "--page", "/missing"],
		"Error: Page the app/missing returned HTTP 404.",
		["1.png: a PNG image"],
	],
	["text that only the hidden menu holds", ["--text", "Settings"], "TimeoutError: locator.waitFor: Timeout 5000ms exceeded.", []],
	[
		"a second page that is a file",
		["--page", "/notes", "--page", "file:///tmp/page.html"],
		"Invalid --page: expected an HTTP(S) URL or page path.",
		[],
	],
] as const) {
	browser.it(
		`${name} fails the check, and only screenshots of this run are left after a longer run before it`,
		[],
		function* ({ checks, outcome, screenshots }) {
			yield* checks("--page", "/", "--page", "/notes");

			yield* checks(...args);

			yield* outcomes([
				["outcome", () => outcome(), `failed: ${reason}`],
				["screenshots", () => screenshots(), captures],
			]);
		},
	);
}
