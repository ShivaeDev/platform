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
		function* ({ heading, notices, pressRefresh, secondsPass, serverAnswers, serverRenames }) {
			yield* serverAnswers(answer);
			yield* pressRefresh();
			yield* serverRenames("Annual report");
			expect(yield* notices()).toStrictEqual([shown]);

			yield* secondsPass(3);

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
