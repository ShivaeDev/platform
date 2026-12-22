import { Cause, Effect } from "effect";
import { expect } from "vitest";
import { atLeast, atMost, lessThan } from "#server/outcomeMatchers.ts";
import { outcomes } from "#server/outcomes.ts";
import { refusal } from "#test/attempt.ts";
import { OUTCOME_STORIES } from "#test/failureReport.ts";
import { outcomeTable } from "#test/outcomeTable.ts";
import { storyRunner } from "#test/storyRunner.ts";

const MISMATCH = /^died: expected .+ to match object /u;

outcomeTable.it(
	"reads each row once in the order written, against a value, a partial object, a matcher or a bound",
	[],
	function* ({ collections, count, details, loop, next }) {
		const first = yield* next();
		const looped = yield* loop();

		yield* outcomes([
			["reading 1", first, 1],
			["reading 2", () => next(), 2],
			["readings taken", () => count(), 2],
			["part of the details", () => details(), { counter: { reading: { value: 2 } } }],
			["a matcher", () => details(), expect.objectContaining({ status: "ready" })],
			["a bound", () => count(), lessThan(3)],
			["bounds inside an object", () => details(), { counter: { reading: { value: atMost(2) } } }],
			["the other bound", () => count(), atLeast(2)],
			["a Set inside a matcher", () => collections(), expect.objectContaining({ tags: new Set(["counted"]) })],
			["a Map inside a matcher", () => Effect.map(collections(), ({ readings }) => readings), expect.arrayContaining([new Map([["count", 2]])])],
			["a value that refers to itself", () => loop(), looped],
			["an empty object", {}, {}],
		]);
	},
);

outcomeTable.it(
	"finds a difference inside a Set, a Map, an error or a value that refers to itself, and a list for an object",
	[],
	function* ({ collections, loop }) {
		const looped = yield* loop();
		const list: unknown = ["counted"];

		yield* outcomes([
			[
				"Set",
				() => refusal(outcomes([["tags", () => collections(), expect.objectContaining({ tags: new Set(["other"]) })]])),
				expect.stringMatching(MISMATCH),
			],
			[
				"Map",
				() =>
					refusal(
						outcomes([["readings", () => Effect.map(collections(), ({ readings }) => readings), expect.arrayContaining([new Map([["count", 1]])])]]),
					),
				expect.stringMatching(MISMATCH),
			],
			["loop", () => refusal(outcomes([["loop", () => loop(), { name: "other", self: looped }]])), expect.stringMatching(MISMATCH)],
			["list", () => refusal(outcomes([["list", list, { length: 1 }]])), expect.stringMatching(MISMATCH)],
			[
				"the message of an error in a partial object",
				() =>
					refusal(
						outcomes([["order", { error: new Cause.NoSuchElementError("sold out"), id: 1 }, { error: new Cause.NoSuchElementError("closed") }]]),
					),
				expect.stringMatching(MISMATCH),
			],
		]);
	},
);

storyRunner.it(
	"shows only the wrong rows, with their labels, at the line of the outcomes call",
	[],
	function* ({ changedRows, diff, failedAt, run }) {
		yield* run("outcomeStories");

		yield* outcomes([
			["one wrong row", () => changedRows("Outcome Table Story: one wrong row"), ['-     "first reading": 10,', '+     "first reading": 1,']],
			["its line", () => failedAt("Outcome Table Story: one wrong row"), `at ${OUTCOME_STORIES}:7:9`],
			[
				"two rows with one label",
				() => changedRows("Outcome Table Story: rows tell their lines in stated order"),
				['-     "z reading": 10,', '+     "z reading": 1,', '-     "z reading": 0,', '+     "z reading": 3,'],
			],
			[
				"a wrong row beside a matcher that matches",
				() => changedRows("Outcome Table Story: wrong row beside a matching containing matcher"),
				['-     "first reading": 10,', '+     "first reading": 1,'],
			],
			[
				"below a bound",
				() => changedRows("Outcome Table Story: lessThan mismatch"),
				['-     "counter reading": lessThan(1),', '+     "counter reading": 1,'],
			],
			[
				"at most a bound",
				() => changedRows("Outcome Table Story: atMost mismatch"),
				['-     "counter reading": atMost(0),', '+     "counter reading": 1,'],
			],
			[
				"at least a bound",
				() => changedRows("Outcome Table Story: atLeast mismatch"),
				['-     "counter reading": atLeast(2),', '+     "counter reading": 1,'],
			],
			[
				"an empty object where something was seen",
				() => changedRows("Outcome Table Story: an empty object where something was seen"),
				['-       "counter": {},', '+       "counter": {', '+         "reading": {', '+           "value": 1,', '+         "status": "ready",'],
			],
			["fields that match", () => diff("Outcome Table Story: nested partial mismatch"), expect.not.stringContaining('"status"')],
			[
				"the nested difference",
				() => diff("Outcome Table Story: nested partial mismatch"),
				expect.stringMatching(/- +"value": 10,\n\+ +"value": 1,/u),
			],
		]);
	},
);

storyRunner.it("stops at a readout that fails, before it reads the next row", [], function* ({ outcome, run }) {
	yield* run("outcomeStories");

	const failure = yield* outcome("Outcome Table Story: unavailable readout");
	expect(failure).toMatch(/^the counter is unavailable\n/u);
	expect(failure).toContain("the test failed before the story told a line");
});
