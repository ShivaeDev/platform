import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { installed, onTheWeb, phoneParts } from "#test/parts/story.tsx";

const NEWER = { newerVersion: true } as const;

const FOUND = "A new version is in the store.";
const TRY_LATER = "That did not work. Try again later.";
const AVAILABLE = [FOUND, "Update"];
const READY = ["A new version is ready.", "Restart"];
const IN_STORE = [FOUND, "Open the store"];

phoneParts.it(
	"on Android, a notice offers the update, which downloads while the app runs and installs with one restart",
	[installed("Android", NEWER)],
	function* ({ click, downloadFinishes, offer, personAccepts, runningVersion }) {
		expect(yield* offer()).toStrictEqual(AVAILABLE);

		yield* click("Update");
		yield* personAccepts();
		expect(yield* offer()).toBeUndefined();

		yield* downloadFinishes();
		yield* outcomes([
			["offer", () => offer(), READY],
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
			["offer", () => offer(), AVAILABLE],
			["problem", () => problem(), undefined],
		]);

		yield* click("Update");
		yield* personAccepts();
		yield* downloadFails();
		expect(yield* offer()).toStrictEqual(AVAILABLE);

		yield* click("Update");
		yield* personAccepts();
		expect(yield* offer()).toBeUndefined();
	},
);

phoneParts.it(
	"a running download is not offered a second time when the person comes back to the app or after the phone ended the app",
	[installed("Android", NEWER)],
	function* ({ click, closesAndReopens, downloadFinishes, offer, personAccepts, resumes }) {
		yield* click("Update");
		yield* resumes();
		expect(yield* offer()).toStrictEqual([FOUND, "Update waits"]);

		yield* personAccepts();
		yield* closesAndReopens();
		expect(yield* offer()).toBeUndefined();

		yield* downloadFinishes();
		yield* closesAndReopens();
		expect(yield* offer()).toStrictEqual(READY);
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

		expect(yield* offer()).toStrictEqual(READY);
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
			["offer", () => offer(), READY],
			["problem", () => problem(), TRY_LATER],
		]);
	},
);

phoneParts.it(
	"an update that Play does not download inside the app opens the app's page in Play",
	[installed("Android", { inApp: false, newerVersion: true })],
	function* ({ click, offer, storePage }) {
		expect(yield* offer()).toStrictEqual(IN_STORE);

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
		expect(yield* offer()).toStrictEqual(IN_STORE);

		yield* goesOffline();
		yield* click("Open the store");
		yield* outcomes([
			["offer", () => offer(), IN_STORE],
			["problem", () => problem(), TRY_LATER],
		]);

		yield* comesOnline();
		yield* click("Open the store");
		expect(yield* storePage()).toBe("https://apps.apple.com/app/id1234567890");
	},
);

phoneParts.it(
	"on an iPhone in Germany, an app sold only there offers its update and opens its page",
	[installed("iOS", { ...NEWER, country: "DE" })],
	function* ({ click, offer, storePage }) {
		expect(yield* offer()).toStrictEqual(IN_STORE);

		yield* click("Open the store");

		expect(yield* storePage()).toBe("https://apps.apple.com/app/id1234567890");
	},
);

phoneParts.it(
	"a store that does not answer for ten seconds says so after a tap, and is asked again when the person comes back",
	[installed("Android", NEWER)],
	function* ({ click, offer, personAccepts, problem, resumes, storeHoldsNextAnswer, tenSecondsPass }) {
		yield* storeHoldsNextAnswer();
		yield* click("Update");
		yield* tenSecondsPass();
		yield* outcomes([
			["offer", () => offer(), AVAILABLE],
			["problem", () => problem(), TRY_LATER],
		]);

		yield* storeHoldsNextAnswer();
		yield* resumes();
		yield* tenSecondsPass();
		yield* click("Update");
		yield* personAccepts();
		expect(yield* offer()).toBeUndefined();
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
