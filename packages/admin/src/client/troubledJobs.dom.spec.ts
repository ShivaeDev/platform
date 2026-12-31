import { expect } from "vitest";
import { jobsStory, syncUntaken } from "#test/jobsStory.ts";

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
