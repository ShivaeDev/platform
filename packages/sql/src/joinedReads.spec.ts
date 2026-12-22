import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { dashboardRows, queries } from "#test/queries.ts";

const latest = { pullRequestId: 3, reportId: 30, score: 9, title: "Latest", updatedAt: "2026-10-25T12:00:00.000Z" };
const unreported = { pullRequestId: 2, reportId: null, score: null, title: "Unreported", updatedAt: "2026-10-25T11:00:00.000Z" };

queries.it(
	"a joined read decodes both tables, and a left join keeps the pull request without a report",
	[dashboardRows()],
	function* ({ listPullRequests, listReports }) {
		yield* outcomes([
			["pull requests since 11:00 UTC, given with an offset", () => listPullRequests("2026-10-25T13:00:00+02:00"), [unreported, latest]],
			["reports since then", () => listReports("2026-10-25T13:00:00+02:00"), [latest]],
		]);
	},
);
