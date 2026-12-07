import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { openedAt, reportApps } from "#test/query-failures/story.tsx";

for (const [answer, shown] of [
	["ServiceUnavailable", "Reports are down for maintenance"],
	["AuthUnavailable", "Sign-in is unavailable right now"],
	["TooManyRequests", "Too many reads. Wait a moment."],
] as const) {
	reportApps.it(
		`a route's query that fails to refresh with ${answer} reads the report again on its own and the notice goes once the read succeeds`,
		[openedAt("/report")],
		function* ({ heading, notices, pressRefresh, retryShows, serverAnswers, serverRenames }) {
			yield* serverAnswers(answer);
			yield* pressRefresh();
			yield* serverRenames("Annual report");
			expect(yield* notices()).toStrictEqual([shown]);

			yield* retryShows("Annual report");

			yield* outcomes([
				["heading", () => heading(), "Annual report"],
				["notices", () => notices(), []],
			]);
		},
	);
}

reportApps.it(
	"a route's query that fails to refresh with Conflict keeps its notice as time passes, until Retry",
	[openedAt("/report")],
	function* ({ heading, notices, pressRefresh, secondsPass, serverAnswers, serverRenames }) {
		yield* serverAnswers("Conflict");
		yield* pressRefresh();
		yield* serverRenames("Annual report");

		yield* secondsPass(3);

		yield* outcomes([
			["heading", () => heading(), "Quarterly report"],
			["notices", () => notices(), ["The report changed while it was read"]],
		]);
	},
);

for (const answer of ["ServiceUnavailable", "TooManyRequests"] as const) {
	reportApps.it(
		`a route whose first read fails with ${answer} loads the report on its own once the read succeeds`,
		[openedAt("/report", "its default failure wording", answer)],
		function* ({ heading, retryShows, screenFailure }) {
			expect(yield* heading()).toBe("no heading");

			yield* retryShows("Quarterly report");

			yield* outcomes([
				["heading", () => heading(), "Quarterly report"],
				["failure screen", () => screenFailure(), []],
			]);
		},
	);
}

for (const event of ["online", "visibilitychange"] as const) {
	reportApps.it(
		`a route whose first read fails with ServiceUnavailable loads the report at once on the browser's ${event} event`,
		[openedAt("/report", "its default failure wording", "ServiceUnavailable")],
		function* ({ browserResumes, heading, shows }) {
			yield* browserResumes(event);
			yield* shows("Quarterly report");

			expect(yield* heading()).toBe("Quarterly report");
		},
	);
}

reportApps.it(
	"a route whose first read fails with Conflict keeps its failure screen with Retry as time passes",
	[openedAt("/report", "its default failure wording", "Conflict")],
	function* ({ heading, screenFailure, secondsPass }) {
		yield* secondsPass(60);

		yield* outcomes([
			["heading", () => heading(), "no heading"],
			["failure screen", () => screenFailure(), ["The report changed while it was read Retry"]],
		]);
	},
);

reportApps.it(
	"a route whose reads keep failing with ServiceUnavailable asks again after one, two and then four seconds, not every second",
	[openedAt("/report", "its default failure wording", "ServiceUnavailable")],
	function* ({ reads, secondsPass, serverAnswers }) {
		yield* serverAnswers("ServiceUnavailable", "ServiceUnavailable", "ServiceUnavailable", "ServiceUnavailable", "ServiceUnavailable");

		yield* secondsPass(10);

		expect(yield* reads()).toBe("4 times");
	},
);
