import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { bundledApp } from "#test/session-app/bundled.ts";
import { openedAt, sessionApps } from "#test/session-app/story.tsx";

function report(message: string) {
	return { kind: "error", message, url: window.location.href };
}

const FAILURE_SCREEN = "Something went wrong. Try again. Retry";

const brokenShell = openedAt("/count", "alice", { caught: "a broken shell", routing: "a shell that is broken" });
const brokenNotices = openedAt("/count", "alice", { caught: "a broken notice host", routing: "a notice host that is broken" });

for (const [part, opened, message] of [
	["shell", brokenShell, "Broken shell"],
	["notices", brokenNotices, "Broken notices"],
] as const) {
	sessionApps.it(
		`an app whose ${part} throws while rendering shows the failure screen without the shell and is reported once`,
		[opened],
		function* ({ errorReports, failure, shelled }) {
			yield* outcomes([
				["failure", () => failure(), [FAILURE_SCREEN]],
				["in the shell", () => shelled(), false],
				["reports", () => errorReports(), [report(message)]],
			]);
		},
	);

	sessionApps.it(
		`Retry opens the page in its shell once the cause of the crashed ${part} is gone`,
		[opened],
		function* ({ appIsFixed, errorReports, pressRetry, shellHeading }) {
			yield* appIsFixed();

			yield* pressRetry();

			yield* outcomes([
				["heading in the shell", () => shellHeading(), "Count"],
				["reports", () => errorReports(), [report(message)]],
			]);
		},
	);

	sessionApps.it(
		`Retry on a crashed ${part} that still throws shows the failure screen again and reports the second crash`,
		[opened],
		function* ({ errorReports, failure, pressRetry }) {
			yield* pressRetry();

			yield* outcomes([
				["failure", () => failure(), [FAILURE_SCREEN]],
				["reports", () => errorReports(), [report(message), report(message)]],
			]);
		},
	);
}

sessionApps.it(
	"Back leaves a page on which the shell crashes for the page before it, inside the shell",
	[openedAt("/count", "alice", { caught: "a broken shell", routing: "a shell that breaks on the notes page" })],
	function* ({ failure, follow, goesBack, shellHeading }) {
		yield* follow("Notes");
		expect(yield* failure()).toStrictEqual([FAILURE_SCREEN]);

		yield* goesBack();

		expect(yield* shellHeading()).toBe("Count");
	},
);

sessionApps.it(
	"a crashed shell's failure screen uses the notice host's wording",
	[
		openedAt("/count", "alice", {
			caught: "a broken shell",
			routing: "a shell that is broken and a notice host that words failures",
		}),
	],
	function* ({ failure }) {
		expect(yield* failure()).toStrictEqual(["The app's own words. Retry"]);
	},
);

sessionApps.it(
	"Retry reads a failed query that the shell threw again and opens the page in its shell",
	[
		openedAt("/count", "alice", {
			caught: "the almanac's failed read",
			routing: "a shell that shows the modules' menus",
			site: "an almanac in the menu whose query dies on the server",
		}),
	],
	function* ({ almanacIsFixed, failure, pressRetry, shellText }) {
		expect(yield* failure()).toStrictEqual([FAILURE_SCREEN]);
		yield* almanacIsFixed();

		yield* pressRetry();

		expect(yield* shellText()).toBe("Sunrise at sevenCount3");
	},
);

for (const [part, path, options, crash] of [
	[
		"page",
		"/fragile",
		{ caught: "a broken screen and a broken failure screen", routing: "its own failure screen, which is broken" },
		"Broken screen",
	],
	[
		"shell",
		"/count",
		{ caught: "a broken shell and a broken failure screen", routing: "a shell that is broken, like its own failure screen" },
		"Broken shell",
	],
] as const) {
	sessionApps.it(
		`when the app's own failure screen throws over a crashed ${part}, the default one shows and both crashes are reported once`,
		[openedAt(path, "alice", options)],
		function* ({ errorReports, failure }) {
			yield* outcomes([
				["failure", () => failure(), [FAILURE_SCREEN]],
				["reports", () => errorReports(), [report("Broken failure screen"), report(crash)]],
			]);
		},
	);
}

sessionApps.it(
	"an app in an app bundle whose shell throws while rendering shows the failure screen, and the named host records the crash under alice's name",
	[bundledApp, brokenShell],
	function* ({ failure, hostReports }) {
		yield* outcomes([
			["failure", () => failure(), [FAILURE_SCREEN]],
			[
				"host reports",
				() => hostReports(),
				{
					answered: [{ path: "/_platform/errors", status: HttpStatus.fromLiteral("Accepted") }],
					logged: [{ message: "Broken shell", user: "alice" }],
				},
			],
		]);
	},
);
