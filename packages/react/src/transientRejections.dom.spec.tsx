import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { openedAt, reportApps } from "#test/query-failures/story.tsx";

reportApps.it(
	"a route's query that fails to refresh with the app's ReportSyncing, whose class marks it transient, offers Retry, reads the report again on its own and the notice goes",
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
	"a route whose first read fails with the app's ReportSyncing, whose class marks it transient, offers Retry and loads the report on its own",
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
	"a QueryView whose refresh fails with the app's ReportSyncing, whose class marks it transient, reads the report again on its own and its failure goes",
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
	"a route whose first read fails with the app's ReportLocked, whose class is not marked transient, offers no Retry and still shows it as time passes",
	[openedAt("/report", "its default failure wording", "ReportLocked")],
	function* ({ reads, screenFailure, secondsPass }) {
		expect(yield* screenFailure()).toStrictEqual(["The report is locked for the audit"]);

		yield* secondsPass(3);

		yield* outcomes([
			["failure screen", () => screenFailure(), ["The report is locked for the audit"]],
			["reads", () => reads(), "once"],
		]);
	},
);

reportApps.it(
	"a route whose first read fails with the platform's ServiceUnavailable, whose class marks it transient, offers Retry and loads the report on its own",
	[openedAt("/report", "its default failure wording", "ServiceUnavailable")],
	function* ({ heading, screenFailure, secondsPass }) {
		expect(yield* screenFailure()).toStrictEqual(["Reports are down for maintenance Retry"]);

		yield* secondsPass(2);

		yield* outcomes([
			["heading", () => heading(), "Quarterly report"],
			["failure screen", () => screenFailure(), []],
		]);
	},
);
