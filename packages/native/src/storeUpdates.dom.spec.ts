import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { installed, onTheWeb, phoneParts } from "#test/parts/story.tsx";

const NEWER = { newerVersion: true } as const;

phoneParts.it(
	"on Android, an update downloads while the app runs and installs with one restart",
	[installed("Android", NEWER)],
	function* ({ click, downloadFinishes, downloads, offer, personAccepts, runningVersion }) {
		expect(yield* offer()).toBe("A new version is out");

		yield* click("Update");
		yield* personAccepts();
		expect(yield* offer()).toBe("Downloading");

		yield* downloads(0.4);
		expect(yield* offer()).toBe("Downloading, 40%");

		yield* downloadFinishes();
		yield* outcomes([
			["offer", () => offer(), "The new version is ready"],
			["running version", () => runningVersion(), "old"],
		]);

		yield* click("Restart");
		expect(yield* runningVersion()).toBe("new");
	},
);

phoneParts.it(
	"an update that the person declines or whose download fails is offered again and can start again",
	[installed("Android", NEWER)],
	function* ({ click, downloadFails, offer, personAccepts, personDeclines, problem }) {
		yield* click("Update");
		yield* personDeclines();
		yield* outcomes([
			["offer", () => offer(), "A new version is out"],
			["problem", () => problem(), ""],
		]);

		yield* click("Update");
		yield* personAccepts();
		yield* downloadFails();
		expect(yield* offer()).toBe("A new version is out");

		yield* click("Update");
		yield* personAccepts();
		expect(yield* offer()).toBe("Downloading");
	},
);

phoneParts.it(
	"a running download is not offered a second time when the person comes back to the app, to its screen or after the phone ended the app",
	[installed("Android", NEWER)],
	function* ({ click, closesAndReopens, downloadFinishes, offer, personAccepts, resumes }) {
		yield* click("Update");
		yield* resumes();
		yield* click("Leave the note");
		yield* click("Back to the note");
		expect(yield* offer()).toBe("Downloading");

		yield* personAccepts();
		yield* closesAndReopens();
		expect(yield* offer()).toBe("Downloading");

		yield* downloadFinishes();
		yield* closesAndReopens();
		expect(yield* offer()).toBe("The new version is ready");
	},
);

phoneParts.it(
	"a download that finishes before Play's earlier answer arrives stays ready",
	[installed("Android", NEWER)],
	function* ({ click, downloadFinishes, offer, personAccepts, resumes, storeAnswersLate, storeHoldsNextAnswer }) {
		yield* click("Update");
		yield* personAccepts();
		yield* storeHoldsNextAnswer();
		yield* resumes();
		yield* downloadFinishes();

		yield* storeAnswersLate();

		expect(yield* offer()).toBe("The new version is ready");
	},
);

phoneParts.it(
	"an update that cannot be installed says so and stays ready",
	[installed("Android", NEWER)],
	function* ({ click, downloadFinishes, offer, personAccepts, problem, storageFills }) {
		yield* click("Update");
		yield* personAccepts();
		yield* downloadFinishes();
		yield* storageFills();

		yield* click("Restart");

		yield* outcomes([
			["offer", () => offer(), "The new version is ready"],
			["problem", () => problem(), "That did not work"],
		]);
	},
);

phoneParts.it(
	"an update that Play does not download inside the app opens the app's page in Play",
	[installed("Android", { inApp: false, newerVersion: true })],
	function* ({ click, offer, storePage }) {
		expect(yield* offer()).toBe("A new version is in the store");

		yield* click("Open the store");

		expect(yield* storePage()).toBe("market://details?id=com.example.notes");
	},
);

phoneParts.it(
	"on iOS, an update that comes out while the app is in the background opens the App Store's page, and says so when that cannot be found",
	[installed("iOS")],
	function* ({ click, comesOnline, goesOffline, offer, problem, resumes, storePage, storePublishes }) {
		yield* storePublishes();
		yield* resumes();
		expect(yield* offer()).toBe("A new version is in the store");

		yield* goesOffline();
		yield* click("Open the store");
		yield* outcomes([
			["offer", () => offer(), "A new version is in the store"],
			["problem", () => problem(), "That did not work"],
		]);

		yield* comesOnline();
		yield* click("Open the store");
		expect(yield* storePage()).toBe("https://apps.apple.com/app/id1234567890");
	},
);

phoneParts.it(
	"a store that does not answer for ten seconds says so after a tap, and is asked again when the person comes back",
	[installed("Android", NEWER)],
	function* ({ click, offer, problem, resumes, storeHoldsNextAnswer, tenSecondsPass }) {
		yield* storeHoldsNextAnswer();
		yield* click("Update");
		yield* tenSecondsPass();
		yield* outcomes([
			["offer", () => offer(), "A new version is out"],
			["problem", () => problem(), "That did not work"],
		]);

		yield* storeHoldsNextAnswer();
		yield* resumes();
		yield* tenSecondsPass();
		yield* click("Update");
		expect(yield* offer()).toBe("Downloading");
	},
);

for (const [what, given] of [
	["that Play did not install", { installedFrom: "elsewhere", newerVersion: true }],
	["whose store plugin refuses every call", { broken: "refuses", newerVersion: true }],
	["whose store plugin never answers", { broken: "silent", newerVersion: true }],
] as const) {
	phoneParts.it(`an app ${what} offers no update and works`, [installed("Android", given)], function* ({ click, offer, saved, taps }) {
		yield* click("Save note");

		yield* outcomes([
			["offer", () => offer(), undefined],
			["saved", () => saved(), "1 saved"],
			["taps", () => taps(), ["LIGHT"]],
		]);
	});
}

phoneParts.it("on the web, the same screen offers no update and saves a note without a tap", [onTheWeb()], function* ({ click, offer, saved, taps }) {
	yield* click("Save note");

	yield* outcomes([
		["offer", () => offer(), undefined],
		["saved", () => saved(), "1 saved"],
		["taps", () => taps(), []],
	]);
});
