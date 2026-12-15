import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { developmentBuild, installed, onTheWeb, pageUpdates } from "#test/updates/story.tsx";

const PLENTY = { android: 4, ios: 4 } as const;

for (const system of ["Android", "iOS"] as const) {
	pageUpdates.it(
		`on ${system}, an update that arrives while the app runs starts when the person restarts, and the person stays signed in`,
		[installed({ system })],
		function* ({ click, login, offer, publishes, restarts, resumes, running, closesAndReopens }) {
			yield* publishes("the second page");
			expect(yield* offer()).toBeUndefined();

			yield* resumes();
			yield* outcomes([
				["offer", () => offer(), "The new version is ready"],
				["running", () => running(), "the installed page"],
			]);

			yield* click("Restart");
			expect(yield* restarts()).toStrictEqual(["the second page"]);

			yield* closesAndReopens();
			yield* outcomes([
				["offer", () => offer(), undefined],
				["running", () => running(), "the second page"],
				["login", () => login(), "alice-signed-credential"],
			]);
		},
	);
}

pageUpdates.it(
	"an update that nobody restarts into starts when the app opens again, also without a connection",
	[installed()],
	function* ({ closesAndReopens, goesOffline, publishes, resumes, running }) {
		yield* publishes("the second page");
		yield* resumes();
		yield* goesOffline(true);

		yield* closesAndReopens();

		expect(yield* running()).toBe("the second page");
	},
);

pageUpdates.it(
	"an update waits while something the person typed is not saved",
	[installed()],
	function* ({ click, offer, problem, publishes, restarts, resumes, types }) {
		yield* publishes("the second page");
		yield* types("Buy milk");
		yield* resumes();
		expect(yield* offer()).toBe("The new version waits until you save");

		yield* click("Restart");
		yield* outcomes([
			["problem", () => problem(), "That did not work"],
			["restarts", () => restarts(), []],
		]);

		yield* click("Save note");
		expect(yield* offer()).toBe("The new version is ready");
		yield* click("Restart");
		expect(yield* restarts()).toStrictEqual(["the second page"]);
	},
);

pageUpdates.it(
	"an app that is too old for an update sends the person to the store and downloads nothing",
	[installed()],
	function* ({ click, holds, offer, publishes, resumes, storeOpened }) {
		yield* publishes("a page for new native code", { minimumBuild: PLENTY });
		yield* resumes();
		yield* outcomes([
			["offer", () => offer(), "This app is too old"],
			["holds", () => holds(), []],
		]);

		yield* click("Open the store");

		expect(yield* storeOpened()).toBe(true);
	},
);

pageUpdates.it(
	"an app that was too old takes the update after the store's newer build is installed",
	[installed()],
	function* ({ closesAndReopens, installsStoreBuild, offer, publishes, resumes }) {
		yield* installsStoreBuild(4, "the page of build 4");
		yield* publishes("a page for new native code", { minimumBuild: PLENTY });

		yield* closesAndReopens();
		yield* resumes();

		expect(yield* offer()).toBe("The new version is ready");
	},
);

pageUpdates.it(
	"a newer store build starts with its own page, and an update that waited is gone",
	[installed()],
	function* ({ closesAndReopens, holds, installsStoreBuild, offer, publishes, resumes, running }) {
		yield* publishes("the second page");
		yield* resumes();

		yield* installsStoreBuild(4, "the page of build 4");
		yield* closesAndReopens();

		yield* outcomes([
			["offer", () => offer(), undefined],
			["running", () => running(), "the page of build 4"],
			["holds", () => holds(), []],
		]);
	},
);

pageUpdates.it(
	"a newer page in a store build of the same number replaces the page that was downloaded before",
	[installed()],
	function* ({ closesAndReopens, installsStoreBuild, publishes, resumes, running }) {
		yield* publishes("the second page");
		yield* resumes();
		yield* closesAndReopens();
		expect(yield* running()).toBe("the second page");

		yield* installsStoreBuild(3, "a page built later");
		yield* closesAndReopens();

		expect(yield* running()).toBe("a page built later");
	},
);

pageUpdates.it(
	"a host that goes back to an older page takes back an update that waits, and leaves the page that runs",
	[installed()],
	function* ({ closesAndReopens, holds, offer, publishes, resumes, running }) {
		yield* publishes("the second page");
		yield* resumes();
		yield* closesAndReopens();
		const third = yield* publishes("the third page");
		yield* resumes();
		expect(yield* offer()).toBe("The new version is ready");

		yield* third.withdrawn;
		yield* resumes();
		yield* closesAndReopens();

		yield* outcomes([
			["offer", () => offer(), undefined],
			["running", () => running(), "the second page"],
			["holds", () => holds(), ["the second page, success"]],
		]);
	},
);

pageUpdates.it(
	"an update that the host takes back while the app is closed does not start when the person opens it",
	[installed()],
	function* ({ closesAndReopens, holds, offer, publishes, resumes, running }) {
		const second = yield* publishes("the second page");
		yield* resumes();
		expect(yield* offer()).toBe("The new version is ready");

		yield* second.withdrawn;
		yield* closesAndReopens();

		yield* outcomes([
			["offer", () => offer(), undefined],
			["running", () => running(), "the installed page"],
			["holds", () => holds(), []],
		]);
	},
);

pageUpdates.it(
	"an update that the host replaces while the app is closed gives way to the newer one",
	[installed()],
	function* ({ closesAndReopens, holds, offer, publishes, resumes, running }) {
		yield* publishes("the second page");
		yield* resumes();
		expect(yield* offer()).toBe("The new version is ready");

		yield* publishes("the third page");
		yield* closesAndReopens();

		yield* outcomes([
			["running", () => running(), "the installed page"],
			["holds", () => holds(), ["the third page, pending"]],
		]);
	},
);

pageUpdates.it(
	"a host that goes back to an older page leaves the newer page that runs, and downloads nothing",
	[installed()],
	function* ({ closesAndReopens, holds, offer, publishes, resumes, running }) {
		yield* publishes("the second page");
		yield* resumes();
		yield* closesAndReopens();
		const third = yield* publishes("the third page");
		yield* resumes();
		yield* closesAndReopens();

		yield* third.withdrawn;
		yield* resumes();

		yield* outcomes([
			["offer", () => offer(), undefined],
			["running", () => running(), "the third page"],
			["holds", () => holds(), ["the third page, success"]],
		]);
	},
);

pageUpdates.it("a host without an update offers none and reports nothing", [installed()], function* ({ offer, received, resumes }) {
	yield* resumes();

	yield* outcomes([
		["offer", () => offer(), undefined],
		["error log", () => received(), []],
	]);
});

pageUpdates.it(
	"a development build keeps the page it was built with",
	[developmentBuild(), installed()],
	function* ({ closesAndReopens, holds, offer, publishes, resumes, running }) {
		yield* publishes("the second page");
		yield* resumes();
		yield* closesAndReopens();

		yield* outcomes([
			["offer", () => offer(), undefined],
			["running", () => running(), "the installed page"],
			["holds", () => holds(), []],
		]);
	},
);

pageUpdates.it("on the web, the same screen offers no update", [onTheWeb()], function* ({ offer }) {
	expect(yield* offer()).toBeUndefined();
});
