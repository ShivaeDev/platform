import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { openedAt, reportApps } from "#test/query-failures/story.tsx";

reportApps.it(
	"the app's own failure screen takes the route's title as its heading and tells a declared rejection by its failure",
	[openedAt("/report/edit", "its own failure screen for every route", "ReportArchived")],
	function* ({ failedAs, heading }) {
		yield* outcomes([
			["heading", () => heading(), "Edit report could not load"],
			["failure", () => failedAs(), "archived"],
		]);
	},
);

reportApps.it(
	"an untitled route's own failure screen keeps its own heading and reads any other failure as unreadable",
	[openedAt("/report", "its own failure screen for every route", "InternalServerError")],
	function* ({ failedAs, heading }) {
		yield* outcomes([
			["heading", () => heading(), "This page could not load"],
			["failure", () => failedAs(), "unreadable"],
		]);
	},
);

reportApps.it(
	"the default failure screen shows a titled route's title above its message",
	[openedAt("/report/edit", "its default failure wording", "InternalServerError")],
	function* ({ heading, screenFailure }) {
		yield* outcomes([
			["heading", () => heading(), "Edit report"],
			["failure screen", () => screenFailure(), ["The server could not read the report Retry"]],
		]);
	},
);

reportApps.it(
	"a route that offers Retry for the app's own ReportLocked shows its message with Retry, and Retry shows the report",
	[openedAt("/report/retryable", "its default failure wording", "ReportLocked")],
	function* ({ heading, pressRetry, retryOffered, screenFailure }) {
		expect(yield* screenFailure()).toStrictEqual(["The report is locked for the audit Retry"]);

		yield* pressRetry();

		yield* outcomes([
			["heading", () => heading(), "Quarterly report"],
			["Retry offered", () => retryOffered(), false],
		]);
	},
);

reportApps.it(
	"a route that offers Retry for ReportLocked still shows its message when a refresh fails with it",
	[openedAt("/report/retryable")],
	function* ({ notices, pressRefresh, serverAnswers }) {
		yield* serverAnswers("ReportLocked");

		yield* pressRefresh();

		expect(yield* notices()).toStrictEqual(["The report is locked for the audit"]);
	},
);
