import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { openedAt, sessionApps } from "#test/session-app/story.tsx";

const boundaryApp = {
	routing: "an error boundary and links in the shell",
	site: "a page that crashes and a page the server refuses",
} as const;

sessionApps.it(
	"after a page crashes into the shell's error boundary, a link in the shell opens its page",
	[openedAt("/crash", "alice", { ...boundaryApp, caught: "a broken screen" })],
	function* ({ follow, heading, location }) {
		expect(yield* heading()).toBe("This page crashed");

		yield* follow("Count");

		yield* outcomes([
			["location", () => location(), "/count"],
			["heading", () => heading(), "Count"],
		]);
	},
);

sessionApps.it(
	"Back leaves a crashed page for the page before it, and Forward returns to the crash",
	[openedAt("/count", "alice", { ...boundaryApp, caught: "a broken screen" })],
	function* ({ follow, goesBack, goesForward, heading }) {
		yield* follow("Crash");
		expect(yield* heading()).toBe("This page crashed");

		yield* goesBack();

		expect(yield* heading()).toBe("Count");

		yield* goesForward();

		expect(yield* heading()).toBe("This page crashed");

		yield* goesBack();

		expect(yield* heading()).toBe("Count");
	},
);

for (const [path, page] of [
	["/closed", "a page"],
	["/closed/guarded", "a page with its own error screen"],
] as const) {
	sessionApps.it(
		`${page} the server refuses while it is open shows not found, not a crash, in an app without a not-found page`,
		[openedAt(path, "alice", { ...boundaryApp, caught: "the page's refusal as not found" })],
		function* ({ errorReports, shellText }) {
			yield* outcomes([
				["shell", () => shellText(), "CountCrashNot Found"],
				["error reports", () => errorReports(), []],
			]);
		},
	);
}

sessionApps.it(
	"a shell that hides its pages on purpose stays as it is when the visitor goes back",
	[openedAt("/start", "alice", { routing: "a shell that can hide its pages", site: "a start page linking to a journal that reads the diary" })],
	function* ({ follow, goesBack, heading, hidePages, path }) {
		yield* follow("Ledger");
		yield* hidePages();

		yield* goesBack();

		yield* outcomes([
			["path", () => path(), "/start"],
			["heading", () => heading(), "Hidden"],
		]);
	},
);
