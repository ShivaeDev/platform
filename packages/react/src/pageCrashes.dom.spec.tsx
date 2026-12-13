import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { openedAt, sessionApps } from "#test/session-app/story.tsx";

const inShell = { routing: "an error boundary and links in the shell" } as const;
const report = { kind: "error", message: "Broken screen", url: window.location.href };
const FAILURE_SCREEN = "CountFragileSomething went wrong. Try again. Retry";

sessionApps.it(
	"a page that throws while rendering shows the failure screen with Retry inside the shell, not the app's own boundary, and is reported once",
	[openedAt("/fragile", "alice", { ...inShell, caught: "a broken screen" })],
	function* ({ errorReports, shellText }) {
		yield* outcomes([
			["shell", () => shellText(), FAILURE_SCREEN],
			["reports", () => errorReports(), [report]],
		]);
	},
);

sessionApps.it(
	"Retry opens a crashed page once its cause is gone",
	[openedAt("/fragile", "alice", { ...inShell, caught: "a broken screen" })],
	function* ({ errorReports, heading, pageIsFixed, pressRetry }) {
		yield* pageIsFixed();

		yield* pressRetry();

		yield* outcomes([
			["heading", () => heading(), "Fragile page"],
			["reports", () => errorReports(), [report]],
		]);
	},
);

sessionApps.it(
	"Retry on a page that still crashes shows the failure screen again and reports the second crash",
	[openedAt("/fragile", "alice", { ...inShell, caught: "a broken screen" })],
	function* ({ errorReports, pressRetry, shellText }) {
		yield* pressRetry();

		yield* outcomes([
			["shell", () => shellText(), FAILURE_SCREEN],
			["reports", () => errorReports(), [report, report]],
		]);
	},
);

sessionApps.it(
	"a page that crashes again after its own error screen's reset is reported again",
	[openedAt("/fragile/own-screen", "alice", { ...inShell, caught: "a broken screen" })],
	function* ({ errorReports, heading, pressTryAgain }) {
		yield* pressTryAgain();

		yield* outcomes([
			["heading", () => heading(), "Broken screen"],
			["reports", () => errorReports(), [report, report]],
		]);
	},
);

sessionApps.it(
	"a link in the shell leads out of a crashed page",
	[openedAt("/fragile", "alice", { ...inShell, caught: "a broken screen" })],
	function* ({ follow, heading, location }) {
		yield* follow("Count");

		yield* outcomes([
			["location", () => location(), "/count"],
			["heading", () => heading(), "Count"],
		]);
	},
);

sessionApps.it(
	"Back leaves a crashed page for the page before it, and Forward returns to the crash",
	[openedAt("/count", "alice", { ...inShell, caught: "a broken screen" })],
	function* ({ follow, goesBack, goesForward, heading, shellText }) {
		yield* follow("Fragile");
		expect(yield* shellText()).toBe(FAILURE_SCREEN);

		yield* goesBack();

		expect(yield* heading()).toBe("Count");

		yield* goesForward();

		expect(yield* shellText()).toBe(FAILURE_SCREEN);
	},
);

sessionApps.it(
	"a route's own error screen still receives the page's error, and its reset opens the page once the cause is gone",
	[openedAt("/fragile/own-screen", "alice", { ...inShell, caught: "a broken screen" })],
	function* ({ errorReports, heading, pageIsFixed, pressTryAgain }) {
		yield* outcomes([
			["heading", () => heading(), "Broken screen"],
			["reports", () => errorReports(), [report]],
		]);
		yield* pageIsFixed();

		yield* pressTryAgain();

		expect(yield* heading()).toBe("Fragile page");
	},
);

sessionApps.it(
	"a page with a loader that crashes on each of two visits is reported once for each visit",
	[openedAt("/fragile/loaded", "alice", { ...inShell, caught: "a broken screen" })],
	function* ({ errorReports, follow, goesBack }) {
		expect(yield* errorReports()).toStrictEqual([report]);
		yield* follow("Count");

		yield* goesBack();

		expect(yield* errorReports()).toStrictEqual([report, report]);
	},
);

for (const [path, page, shown] of [
	["/closed", "a page the server refuses while it is open", "Not Found"],
	["/closed/own-screen", "a refused page with its own error screen", "Not Found"],
	["/room/closed", "a refused page with its own error screen under a route with its own not-found screen", "No such room"],
	["/missing", "a page with its own error screen that finds nothing to show", "Not Found"],
] as const) {
	sessionApps.it(
		`${page} shows the nearest not-found screen and reports no crash`,
		[openedAt(path, "alice", { ...inShell, caught: "the page's refusal as not found" })],
		function* ({ errorReports, shellText }) {
			yield* outcomes([
				["shell", () => shellText(), `CountFragile${shown}`],
				["reports", () => errorReports(), []],
			]);
		},
	);
}

for (const [path, page] of [
	["/lay/child", "a page that throws"],
	["/lay/plain/grandchild", "a page that throws under a layout without a screen"],
] as const) {
	sessionApps.it(
		`${page} inside a layout with its own error screen shows the layout's screen, whose reset opens the page once the cause is gone`,
		[openedAt(path, "alice", { ...inShell, caught: "a broken screen" })],
		function* ({ errorReports, heading, pageIsFixed, pressTryAgain }) {
			yield* outcomes([
				["heading", () => heading(), "Broken screen"],
				["reports", () => errorReports(), [report]],
			]);
			yield* pageIsFixed();

			yield* pressTryAgain();

			expect(yield* heading()).toBe("Fragile page");
		},
	);
}
