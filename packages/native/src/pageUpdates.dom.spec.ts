import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { CAPACITOR } from "#feed/capacitorShell.ts";
import { developmentBuild, installed, onTheWeb, pageUpdates } from "#test/updates/story.tsx";

const PLENTY = { android: 4, ios: 4 } as const;

pageUpdates.it(
	"an update that arrives while the app runs starts when the person restarts, and the person stays signed in",
	[installed()],
	function* ({ click, closesAndReopens, login, offer, publishes, received, restarts, resumes, running }) {
		yield* resumes();
		yield* outcomes([
			["offer of a host without an update", () => offer(), undefined],
			["error log", () => received(), []],
		]);

		yield* publishes("the second page");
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

pageUpdates.it(
	"an update that nobody restarts into starts when the app opens again, also without a connection",
	[installed()],
	function* ({ closesAndReopens, goesOffline, holds, publishes, resumes, running }) {
		yield* publishes("the second page");
		yield* resumes();
		yield* resumes();
		expect(yield* holds()).toStrictEqual(["the second page, pending"]);

		yield* goesOffline(true);

		yield* closesAndReopens();

		expect(yield* running()).toBe("the second page");
	},
);

pageUpdates.it(
	"an update waits while a form holds text that the person did not save",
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
	"an update waits while the host has not answered a removal, also when the person types meanwhile",
	[installed()],
	function* ({ click, offer, problem, publishes, removesNote, restarts, resumes, types }) {
		yield* publishes("the second page");
		yield* resumes();
		const { hostAnswers } = yield* removesNote();
		expect(yield* offer()).toBe("The new version waits until your change is saved");

		yield* click("Restart");
		yield* types("Buy milk");
		yield* outcomes([
			["offer", () => offer(), "The new version waits until your change is saved"],
			["problem", () => problem(), "That did not work"],
			["restarts", () => restarts(), []],
		]);

		yield* hostAnswers();
		expect(yield* offer()).toBe("The new version waits until you save");
		yield* click("Save note");
		yield* click("Restart");
		expect(yield* restarts()).toStrictEqual(["the second page"]);
	},
);

pageUpdates.it(
	"an app that is too old for an update sends the person to the store, and takes it once the store's newer build is installed",
	[installed()],
	function* ({ click, closesAndReopens, holds, installsStoreBuild, offer, publishes, resumes, storeOpened }) {
		yield* publishes("a page for new native code", { minimumBuild: PLENTY });
		yield* resumes();
		yield* outcomes([
			["offer", () => offer(), "This app is too old"],
			["holds", () => holds(), []],
		]);

		yield* click("Open the store");
		expect(yield* storeOpened()).toBe(true);

		yield* installsStoreBuild(4, "the page of build 4");
		yield* publishes("the next page for new native code", { minimumBuild: PLENTY });
		yield* closesAndReopens();
		expect(yield* offer()).toBe("The new version is ready");
	},
);

pageUpdates.it(
	"an app keeps its page when the host's page is built with another Capacitor: a newer one sends the person to the store, an older one is no update",
	[installed()],
	function* ({ click, closesAndReopens, holds, offer, publishes, resumes, running, storeOpened }) {
		yield* publishes("a page built with the next Capacitor", { capacitor: CAPACITOR + 1 });
		yield* resumes();
		yield* closesAndReopens();
		yield* outcomes([
			["offer", () => offer(), "This app is too old"],
			["running", () => running(), "the installed page"],
			["holds", () => holds(), []],
		]);
		yield* click("Open the store");
		expect(yield* storeOpened()).toBe(true);

		yield* publishes("a page built with the Capacitor before", { capacitor: CAPACITOR - 1 });
		yield* closesAndReopens();
		yield* outcomes([
			["offer of the older one", () => offer(), undefined],
			["running after it", () => running(), "the installed page"],
			["holds after it", () => holds(), []],
		]);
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
	"an update that the host takes back does not start, whether the app runs or is closed at that time",
	[installed()],
	function* ({ closesAndReopens, holds, offer, publishes, resumes, running }) {
		const second = yield* publishes("the second page");
		yield* resumes();
		expect(yield* offer()).toBe("The new version is ready");
		yield* second.withdrawn;
		yield* resumes();
		yield* outcomes([
			["offer", () => offer(), undefined],
			["holds", () => holds(), []],
		]);

		const third = yield* publishes("the third page");
		yield* resumes();
		yield* third.withdrawn;
		yield* closesAndReopens();
		yield* outcomes([
			["running", () => running(), "the installed page"],
			["holds", () => holds(), []],
		]);
	},
);

pageUpdates.it(
	"an update that the host replaces while the app is closed gives way to the newer one",
	[installed()],
	function* ({ closesAndReopens, holds, publishes, resumes, running }) {
		yield* publishes("the second page");
		yield* resumes();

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
