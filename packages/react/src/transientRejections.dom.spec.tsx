import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { openedAt, reportApps } from "#test/query-failures/story.tsx";

reportApps.it(
	"a route's query that fails to refresh with the app's transient ReportSyncing offers Retry, reads the report again on its own and the notice goes",
	[openedAt("/report")],
	function* ({ heading, notices, pressRefresh, retryOffered, secondsPass, serverAnswers, serverRenames }) {
		yield* serverAnswers("ReportSyncing");
		yield* pressRefresh();
		yield* serverRenames("Annual report");
		yield* outcomes([
			["notices", () => notices(), ["The report source is still syncing"]],
			["Retry offered", () => retryOffered(), true],
		]);

		yield* secondsPass(2);

		yield* outcomes([
			["heading", () => heading(), "Annual report"],
			["notices", () => notices(), []],
		]);
	},
);

reportApps.it(
	"a route whose first read fails with the app's transient ReportSyncing offers Retry and loads the report on its own",
	[openedAt("/report", "its default failure wording", "ReportSyncing")],
	function* ({ heading, screenFailure, secondsPass }) {
		expect(yield* screenFailure()).toStrictEqual(["The report source is still syncing Retry"]);

		yield* secondsPass(2);

		yield* outcomes([
			["heading", () => heading(), "Quarterly report"],
			["failure screen", () => screenFailure(), []],
		]);
	},
);

reportApps.it(
	"a QueryView whose refresh fails with the app's transient ReportSyncing reads the report again on its own and its failure goes",
	[openedAt("/report/view")],
	function* ({ heading, pressRefresh, screenFailure, secondsPass, serverAnswers, serverRenames }) {
		yield* serverAnswers("ReportSyncing");
		yield* pressRefresh();
		yield* serverRenames("Annual report");
		expect(yield* screenFailure()).toStrictEqual(["ReportSyncing"]);

		yield* secondsPass(2);

		yield* outcomes([
			["heading", () => heading(), "Annual report"],
			["failure", () => screenFailure(), []],
		]);
	},
);

reportApps.it(
	"a route on the browser contract the generator writes, whose wire lists ReportSyncing as transient, loads the report on its own after its first read fails with it",
	[openedAt("/generated/report", "its default failure wording", "ReportSyncing")],
	function* ({ heading, screenFailure, secondsPass }) {
		expect(yield* screenFailure()).toStrictEqual(["The report source is still syncing Retry"]);

		yield* secondsPass(2);

		yield* outcomes([
			["heading", () => heading(), "Quarterly report"],
			["failure screen", () => screenFailure(), []],
		]);
	},
);
