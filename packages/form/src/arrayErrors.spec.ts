import { expect } from "@effect/vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { emptyAnswers, linesWithoutIds, twin, twinAnswers } from "#test/arrayForms.ts";

emptyAnswers.it("submitting shows Required on the empty answer's text and on no other answer", [], function* ({ answerError, submit }) {
	expect(yield* answerError("empty", "text")).toBeUndefined();

	yield* submit();

	yield* outcomes([
		["empty answer's text", () => answerError("empty", "text"), "Required"],
		["first answer's text", () => answerError("first", "text"), undefined],
		["second answer's text", () => answerError("second", "text"), undefined],
	]);
});

emptyAnswers.it(
	"the empty answer's Required moves with it when an answer is inserted before the others",
	[emptyAnswers.submitted()],
	function* ({ answerError, insertAnswerBefore }) {
		expect(yield* answerError("empty", "text")).toBe("Required");

		yield* insertAnswerBefore("first", { id: "inserted", text: "New" });

		yield* outcomes([
			["empty answer's text", () => answerError("empty", "text"), "Required"],
			["second answer's text, now where the empty answer was", () => answerError("second", "text"), undefined],
		]);
	},
);

emptyAnswers.it(
	"the empty answer's Required moves with it when the first answer is removed",
	[emptyAnswers.submitted()],
	function* ({ answerError, removeAnswer }) {
		expect(yield* answerError("empty", "text")).toBe("Required");

		yield* removeAnswer("first");

		yield* outcomes([
			["empty answer's text", () => answerError("empty", "text"), "Required"],
			["second answer's text, now first", () => answerError("second", "text"), undefined],
		]);
	},
);

emptyAnswers.it("the empty answer's Required moves with it to the front", [emptyAnswers.submitted()], function* ({ answerError, moveAnswerToFront }) {
	expect(yield* answerError("empty", "text")).toBe("Required");

	yield* moveAnswerToFront("empty");

	yield* outcomes([
		["empty answer's text", () => answerError("empty", "text"), "Required"],
		["second answer's text, now where the empty answer was", () => answerError("second", "text"), undefined],
	]);
});

twinAnswers.it(
	"of two answers with the same id, the one that stays does not take over the other's rejection",
	[twinAnswers.submitted()],
	function* ({ enter, feedbackAt }) {
		expect(yield* feedbackAt(["answers", 0, "text"])).toBe("Rejected");

		yield* enter("answers", [twin]);

		expect(yield* feedbackAt(["answers", 0, "text"])).toBeUndefined();
	},
);

linesWithoutIds.it(
	"lines without an id keep a rejection at its place while the same text stands there, and lose it with the text",
	[linesWithoutIds.submitted()],
	function* ({ enter, feedbackAt }) {
		yield* enter("lines", [{ text: "Eggs" }, { text: "Flour" }, { text: "Milk" }]);
		expect(yield* feedbackAt(["lines", 0, "text"])).toBe("Rejected");

		yield* enter("lines", [{ text: "Flour" }, { text: "Eggs" }, { text: "Milk" }]);
		yield* outcomes([
			["first line", () => feedbackAt(["lines", 0, "text"]), undefined],
			["second line", () => feedbackAt(["lines", 1, "text"]), undefined],
		]);
	},
);
