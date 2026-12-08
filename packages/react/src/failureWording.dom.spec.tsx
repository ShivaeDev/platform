import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { openedAt, reportApps } from "#test/query-failures/story.tsx";

for (const [answer, shown] of [
	["ReportLocked", "The report is locked for the audit"],
	["Conflict", "The report changed while it was read"],
	["ReportArchived", "Out of service (unexpected)"],
	["ServiceUnavailable", "Out of service (unavailable)"],
	["InternalServerError", "Out of service (unexpected)"],
] as const) {
	reportApps.it(
		`a query view's own failure renderer words a refresh that fails with ${answer} as the failure would read in place`,
		[openedAt("/report/worded", "its failure host's own wording")],
		function* ({ pressRefresh, screenFailure, serverAnswers }) {
			yield* serverAnswers(answer);

			yield* pressRefresh();

			expect(yield* screenFailure()).toStrictEqual([shown]);
		},
	);
}

reportApps.it(
	"a route whose first read fails with the app's own ReportLocked, which its handlers keep silent, shows the rejection's message on its failure screen",
	[openedAt("/report/quiet", "its default failure wording", "ReportLocked")],
	function* ({ notices, screenFailure }) {
		yield* outcomes([
			["failure screen", () => screenFailure(), ["The report is locked for the audit"]],
			["notices", () => notices(), []],
		]);
	},
);
