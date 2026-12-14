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
	"a person who declines Play's dialog is offered the update again and can accept it then",
	[installed("Android", NEWER)],
	function* ({ click, offer, personAccepts, personDeclines, problem }) {
		yield* click("Update");
		yield* personDeclines();
		yield* outcomes([
			["offer", () => offer(), "A new version is out"],
			["problem", () => problem(), ""],
		]);

		yield* click("Update");
		yield* personAccepts();

		expect(yield* offer()).toBe("Downloading");
	},
);

phoneParts.it(
	"a download that fails is offered again and can start again",
	[installed("Android", NEWER)],
	function* ({ click, downloadFails, downloads, offer, personAccepts }) {
		yield* click("Update");
		yield* personAccepts();
		yield* downloads(0.4);

		yield* downloadFails();
		expect(yield* offer()).toBe("A new version is out");

		yield* click("Update");
		yield* personAccepts();
		expect(yield* offer()).toBe("Downloading");
	},
);

phoneParts.it(
	"coming back to the app while Play's dialog is open does not offer the update a second time",
	[installed("Android", NEWER)],
	function* ({ click, offer, resumes }) {
		yield* click("Update");

		yield* resumes();

		expect(yield* offer()).toBe("Downloading");
	},
);

phoneParts.it(
	"a person who leaves the screen while Play's dialog is open comes back to the running download",
	[installed("Android", NEWER)],
	function* ({ click, offer }) {
		yield* click("Update");

		yield* click("Leave the note");
		yield* click("Back to the note");

		expect(yield* offer()).toBe("Downloading");
	},
);

phoneParts.it(
	"an update that was declined while offline can be accepted once the phone is online again",
	[installed("Android", NEWER)],
	function* ({ click, comesOnline, goesOffline, offer, personAccepts, personDeclines }) {
		yield* click("Update");
		yield* goesOffline();
		yield* personDeclines();
		yield* comesOnline();

		yield* click("Update");
		yield* personAccepts();

		expect(yield* offer()).toBe("Downloading");
	},
);

phoneParts.it(
	"an update that finished downloading after the phone ended the app waits for its restart when the app opens again",
	[installed("Android", NEWER)],
	function* ({ click, closesAndReopens, downloadFinishes, offer, personAccepts, resumes }) {
		yield* click("Update");
		yield* personAccepts();

		yield* closesAndReopens();
		expect(yield* offer()).toBe("Downloading");

		yield* downloadFinishes();
		yield* resumes();

		expect(yield* offer()).toBe("The new version is ready");
	},
);

phoneParts.it(
	"an update that cannot be installed says so and stays ready",
	[installed("Android", NEWER)],
	function* ({ click, downloadFinishes, offer, personAccepts, problem, runningVersion, storageFills }) {
		yield* click("Update");
		yield* personAccepts();
		yield* downloadFinishes();
		yield* storageFills();

		yield* click("Restart");

		yield* outcomes([
			["offer", () => offer(), "The new version is ready"],
			["problem", () => problem(), "That did not work"],
			["running version", () => runningVersion(), "old"],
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

phoneParts.it("on iOS, an update opens the app's page in the App Store", [installed("iOS", NEWER)], function* ({ click, offer, storePage }) {
	expect(yield* offer()).toBe("A new version is in the store");

	yield* click("Open the store");

	expect(yield* storePage()).toBe("https://apps.apple.com/app/id1234567890");
});

phoneParts.it(
	"on iOS, an App Store page that cannot be found says so and stays offered",
	[installed("iOS", NEWER)],
	function* ({ click, goesOffline, offer, problem, storePage }) {
		yield* goesOffline();

		yield* click("Open the store");

		yield* outcomes([
			["offer", () => offer(), "A new version is in the store"],
			["problem", () => problem(), "That did not work"],
			["store page", () => storePage(), undefined],
		]);
	},
);

phoneParts.it(
	"on Android, an app that Play did not install offers no update",
	[installed("Android", { installedFrom: "elsewhere", newerVersion: true })],
	function* ({ offer, resumes }) {
		expect(yield* offer()).toBeUndefined();

		yield* resumes();

		expect(yield* offer()).toBeUndefined();
	},
);

phoneParts.it(
	"on iOS, an older app that the App Store did not install offers the App Store's page",
	[installed("iOS", { installedFrom: "elsewhere", newerVersion: true })],
	function* ({ click, storePage }) {
		yield* click("Open the store");

		expect(yield* storePage()).toBe("https://apps.apple.com/app/id1234567890");
	},
);

for (const system of ["Android", "iOS"] as const) {
	phoneParts.it(
		`on ${system}, a version published while the app was in the background is offered when the person comes back`,
		[installed(system)],
		function* ({ offer, resumes, storePublishes }) {
			yield* storePublishes();
			expect(yield* offer()).toBeUndefined();

			yield* resumes();

			expect(yield* offer()).toContain("A new version is");
		},
	);
}

for (const broken of ["refuses", "silent"] as const) {
	phoneParts.it(
		`an app whose store plugin ${broken === "silent" ? "stays silent" : "refuses every call"} opens, works with its other part and opens again`,
		[installed("Android", { broken, newerVersion: true })],
		function* ({ click, closesAndReopens, offer, saved, taps }) {
			yield* click("Save note");
			yield* outcomes([
				["saved", () => saved(), "1 saved"],
				["taps", () => taps(), ["LIGHT"]],
				["offer", () => offer(), undefined],
			]);

			yield* closesAndReopens();

			expect(yield* saved()).toBe("0 saved");
		},
	);
}

phoneParts.it("an app without the storeUpdates part offers no update", [installed("Android", NEWER, "none")], function* ({ offer, resumes }) {
	yield* resumes();

	expect(yield* offer()).toBeUndefined();
});

phoneParts.it("on the web, the same screen offers no update", [onTheWeb()], function* ({ offer }) {
	expect(yield* offer()).toBeUndefined();
});
