import { outcomes } from "#server/outcomes.ts";
import { answerStory } from "#test/answerStory.ts";

answerStory.it("the custom formatter keeps the error detail of a failure and of a defect", [], function* ({ rejectedQuery }) {
	yield* outcomes([
		["fails", () => rejectedQuery("fails"), "failed with SQLSTATE 42501"],
		["dies", () => rejectedQuery("dies"), "died with SQLSTATE 42501"],
	]);
});
