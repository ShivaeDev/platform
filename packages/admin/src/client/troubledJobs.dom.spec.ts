import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { jobsOpen, jobsStory, mailFails, syncUntaken } from "#test/jobsStory.ts";

// React has no words of its own for it.
const UNREADABLE = /^(?:Something went wrong|The jobs cannot be read right now)\. Try again\./u;

jobsStory.it(
	"the overview names the queue whose jobs no worker takes, instead of calling all jobs fine",
	[syncUntaken],
	function* ({ opensOverview, text }) {
		yield* opensOverview();

		const shown = yield* text();
		expect(shown).toContain("SyncNo worker takes them");
		expect(shown).not.toContain("All jobs are fine");
	},
);

jobsStory.it(
	"the page says so when pg-boss has stopped",
	[mailFails(42), jobsOpen("Ada")],
	function* ({ alerts, choosesQueue, clicks, opensJob, opensList, pgBossStops, refreshes, runsDirectly }) {
		yield* opensJob("mail 42");
		yield* pgBossStops();
		yield* clicks("Retry job");
		expect(yield* alerts()).toStrictEqual(["Could not retry this job. Refresh and try again."]);
		yield* opensList("Kept copies");
		yield* refreshes("Jobs health");
		expect((yield* alerts()).filter((words) => UNREADABLE.test(words))).toStrictEqual([
			expect.stringMatching(UNREADABLE),
			expect.stringMatching(UNREADABLE),
		]);
		yield* choosesQueue("Scheduled");
		yield* clicks("Run now");
		yield* outcomes([
			["alerts", () => alerts(), expect.arrayContaining(["Could not run this schedule."])],
			["the request itself", () => runsDirectly("scheduled"), "jobs unavailable for runScheduleNow"],
		]);
	},
);
