import { expect, it } from "vitest";
import { forgetSteps, lastPage, lastSteps, recordPage, recordStep } from "#lastSteps.ts";

it("the page that is open stays known when more was done on it than the steps hold, and when they are forgotten", () => {
	recordPage("/notes/:noteId");
	for (let count = 0; count < 5; count += 1) {
		recordStep("notes.star");
		recordStep("notes.unstar");
	}
	const steps = lastSteps();
	forgetSteps();

	expect([steps.length, steps.includes("/notes/:noteId"), lastSteps(), lastPage()]).toStrictEqual([10, false, [], "/notes/:noteId"]);
});
