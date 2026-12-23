import { Cause, Effect } from "effect";
import { expect } from "vitest";
import { answered } from "#server/answers.ts";
import { atLeast, atMost, lessThan } from "#server/outcomeMatchers.ts";
import { outcomes } from "#server/outcomes.ts";
import { refusal } from "#test/attempt.ts";
import { OUTCOME_STORIES } from "#test/failureReport.ts";
import { outcomeTable } from "#test/outcomeTable.ts";
import { storyRunner } from "#test/storyRunner.ts";

const MISMATCH = /^died: (?:tags|readings|loop|list|order): expected .+, but got /u;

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

outcomeTable.it("stops at a readout that is interrupted", [], function* ({ count, next }) {
	const stopped = yield* answered(
		outcomes([
			["interrupted reading", () => Effect.as(Effect.interrupt, 1), 1],
			["later reading", () => next(), 1],
		]),
	);

	yield* outcomes([
		["the table", stopped, "interrupted"],
		["readings taken after it", () => count(), 0],
	]);
});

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
	"shows only the wrong rows, with their labels, at the line of the outcomes call, and reads on after a readout that fails",
	[],
	function* ({ cause, changedRows, diff, failedAt, message, run }) {
		yield* run("outcomeStories");

		yield* outcomes([
			["one wrong row", () => changedRows("Outcome Table Story: one wrong row"), ['-     "first reading": 10,', '+     "first reading": 1,']],
			[
				"the headline of two long texts",
				() => message("Outcome Table Story: two long texts"),
				'the letter: expected …ote and writes: buy oat milk", but got …ote and writes: buy rye bread"',
			],
			["its headline", () => message("Outcome Table Story: one wrong row"), "first reading: expected 10, but got 1"],
			[
				"the headline of a refusal that did not come",
				() => message("Outcome Table Story: a refusal that did not come"),
				[
					'bob renames the note: expected "failed with not found", but it was allowed and answered "Bob was here"',
					'bob deletes the note: expected StringContaining "failed", but got undefined',
					'bob archives the note: expected "failed with not found", but it was allowed',
				].join("\n"),
			],
			["its line", () => failedAt("Outcome Table Story: one wrong row"), `at ${OUTCOME_STORIES}:8:9`],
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
			[
				"readouts that fail beside a wrong row",
				() => message("Outcome Table Story: unavailable readout"),
				[
					"counter reading: expected Anything, but the readout failed: ReadoutUnavailable: the counter is unavailable",
					"wrong reading: expected 3, but got 2",
					'broken reading: expected "a", but the readout failed: RangeError: Invalid count value: -1',
				].join("\n"),
			],
			[
				"the error of the first readout that failed",
				() => cause("Outcome Table Story: unavailable readout"),
				expect.stringContaining("the counter is unavailable"),
			],
		]);
	},
);
