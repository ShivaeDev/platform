import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { refusal } from "#test/attempt.ts";
import { OUTCOME_STORIES } from "#test/failureReport.ts";
import { outcomeTable } from "#test/outcomeTable.ts";
import { storyRunner } from "#test/storyRunner.ts";

outcomeTable.it("reads each row's readout once, in the order the rows are written, beside a value read before", [], function* ({ count, next }) {
	const first = yield* next();

	yield* outcomes([
		["reading 1", first, 1],
		["reading 2", () => next(), 2],
		["readings taken", () => count(), 2],
	]);
});

outcomeTable.it("compares a row against an asymmetric matcher", [], function* ({ details }) {
	yield* outcomes([["view details", () => details(), expect.objectContaining({ status: "ready" })]]);
});

outcomeTable.it("keeps a failing readout in the typed error channel", [], function* ({ unavailable }) {
	expect(yield* refusal(outcomes([["counter reading", () => unavailable(), 0]]))).toBe("failed with ReadoutUnavailable: the counter is unavailable");
});

const MISMATCH = /^died: expected .+ to match object /u;

outcomeTable.it("compares Sets and Maps inside a containing matcher as toMatchObject does", [], function* ({ collections }) {
	yield* outcomes([
		["counter collections", () => collections(), expect.objectContaining({ tags: new Set(["counted"]) })],
		["counter readings", () => Effect.map(collections(), ({ readings }) => readings), expect.arrayContaining([new Map([["count", 0]])])],
	]);
	expect(yield* refusal(outcomes([["counter collections", () => collections(), expect.objectContaining({ tags: new Set(["other"]) })]]))).toMatch(
		MISMATCH,
	);
	expect(
		yield* refusal(
			outcomes([
				["counter readings", () => Effect.map(collections(), ({ readings }) => readings), expect.arrayContaining([new Map([["count", 1]])])],
			]),
		),
	).toMatch(MISMATCH);
});

outcomeTable.it("compares a value that refers to itself", [], function* ({ loop }) {
	const looped = yield* loop();

	yield* outcomes([["loop", () => loop(), looped]]);
	expect(yield* refusal(outcomes([["loop", () => loop(), { name: "other", self: looped }]]))).toMatch(MISMATCH);
});

for (const [name, line, changedRows] of [
	["one wrong row", 7, ['-     "first reading": 10,', '+     "first reading": 1,']],
	["two wrong rows", 14, ['-     "first reading": 10,', '+     "first reading": 1,', '-     "second reading": 20,', '+     "second reading": 2,']],
] as const) {
	storyRunner.it(
		`reports only the mismatched rows of an outcomes call with ${name} at its line in the spec`,
		[],
		function* ({ changedRows: changedRowsOf, failedAt, runStory }) {
			yield* runStory("outcomeStories", `Outcome Table Story: ${name}`);

			yield* outcomes([
				["changed rows", () => changedRowsOf(), [...changedRows]],
				["failed at", () => failedAt(), `at ${OUTCOME_STORIES}:${line}:9`],
			]);
		},
	);
}

storyRunner.it("reports the wrong row's diff when a containing matcher in another row matches", [], function* ({ changedRows, message, runStory }) {
	yield* runStory("outcomeStories", "Outcome Table Story: wrong row beside a matching containing matcher");

	yield* outcomes([
		["message", () => message(), "expected [ …(2) ] to match object [ …(2) ]"],
		["changed rows", () => changedRows(), ['-     "first reading": 10,', '+     "first reading": 1,']],
	]);
});

storyRunner.it(
	"stops before building later readouts with its readout's error and no diff",
	[],
	function* ({ changedRows, message, outcome, runStory }) {
		yield* runStory("outcomeStories", "Outcome Table Story: unavailable readout");

		yield* outcomes([
			["changed rows", () => changedRows(), []],
			["message", () => message(), "the counter is unavailable"],
		]);
		expect(yield* outcome()).not.toContain("read after");
	},
);
