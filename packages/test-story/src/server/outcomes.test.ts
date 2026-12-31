import { Cause, Effect } from "effect";
import { expect } from "vitest";
import { answered } from "#server/answers.ts";
import { atLeast, atMost, lessThan } from "#server/outcomeMatchers.ts";
import { outcomes } from "#server/outcomes.ts";
import { refusal } from "#test/attempt.ts";
import { OUTCOME_STORIES } from "#test/failureReport.ts";
import { outcomeTable } from "#test/outcomeTable.ts";
import { storyRunner } from "#test/storyRunner.ts";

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
				'died: tags: expected ObjectContaining {"tags":["other"]}, but got {"readings":[{"count":0}],"tags":["counted"]}',
			],
			[
				"Map",
				() =>
					refusal(
						outcomes([["readings", () => Effect.map(collections(), ({ readings }) => readings), expect.arrayContaining([new Map([["count", 1]])])]]),
					),
				'died: readings: expected ArrayContaining [{"count":1}], but got [{"count":0}]',
			],
			[
				"loop",
				() => refusal(outcomes([["loop", () => loop(), { name: "other", self: looped }]])),
				'died: loop, at name: expected "other", but got "loop"',
			],
			["list", () => refusal(outcomes([["list", list, { length: 1 }]])), 'died: list: expected {"length":1}, but got ["counted"]'],
			[
				"the message of an error in a partial object",
				() =>
					refusal(
						outcomes([["order", { error: new Cause.NoSuchElementError("sold out"), id: 1 }, { error: new Cause.NoSuchElementError("closed") }]]),
					),
				"died: order, at error: expected NoSuchElementError: closed, but got NoSuchElementError: sold out",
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
			[
				"the headline of two long texts",
				() => message("Outcome Table Story: two long texts"),
				'the letter: expected …ote and writes: buy oat milk", but got …ote and writes: buy rye bread"',
			],
			["the headline of a wrong row", () => message("Outcome Table Story: one wrong row"), "first reading: expected 10, but got 1"],
			["its diff, which would repeat the headline", () => diff("Outcome Table Story: one wrong row"), ""],
			[
				"the headline of a refusal that did not come",
				() => message("Outcome Table Story: a refusal that did not come"),
				[
					'bob renames the note: expected "failed with not found", but it was allowed and answered "Bob was here"',
					'bob deletes the note: expected StringContaining "failed", but got undefined',
					'bob archives the note: expected "failed with not found", but it was allowed',
				].join("\n"),
			],
			["its line", () => failedAt("Outcome Table Story: one wrong row"), `${OUTCOME_STORIES}:10:9`],
			[
				"two rows with one label",
				() => message("Outcome Table Story: rows tell their lines in stated order"),
				"z reading: expected 10, but got 1\nz reading: expected 0, but got 3",
			],
			[
				"a wrong row beside a matcher that matches",
				() => message("Outcome Table Story: wrong row beside a matching containing matcher"),
				"first reading: expected 10, but got 1",
			],
			["below a bound", () => message("Outcome Table Story: lessThan mismatch"), "counter reading: expected lessThan(1), but got 1"],
			["at most a bound", () => message("Outcome Table Story: atMost mismatch"), "counter reading: expected atMost(0), but got 1"],
			["at least a bound", () => message("Outcome Table Story: atLeast mismatch"), "counter reading: expected atLeast(2), but got 1"],
			[
				"an empty object where something was seen",
				() => message("Outcome Table Story: an empty object where something was seen"),
				'counter details, at counter: expected {}, but got {"reading":{"value":1},"status":"ready"}',
			],
			[
				"a field deep inside",
				() => message("Outcome Table Story: nested partial mismatch"),
				"counter details, at counter.reading.value: expected 10, but got 1",
			],
			["its diff, which would repeat the headline", () => diff("Outcome Table Story: nested partial mismatch"), ""],
			[
				"more wrong fields than the headline names",
				() => message("Outcome Table Story: many wrong fields"),
				[
					"seats, at 0.free: expected true, but got false",
					'seats, at 0.row: expected StringContaining "B", but got "A1"',
					"seats, at 1.free: expected true, but got false",
				].join("\n"),
			],
			[
				"all of them in the diff",
				() => changedRows("Outcome Table Story: many wrong fields"),
				[
					'-         "free": true,',
					'-         "row": StringContaining "B",',
					'+         "free": false,',
					'+         "row": "A1",',
					'-         "free": true,',
					'-         "row": "B2",',
					'+         "free": false,',
					'+         "row": "A2",',
				],
			],
			[
				"a matcher in a list of another length",
				() => message("Outcome Table Story: a matcher in a longer list"),
				'rows: expected ["StringContaining \\"B\\"","A2"], but got ["A1"]',
			],
			[
				"readouts that fail beside a wrong row",
				() => message("Outcome Table Story: unavailable readout"),
				[
					"counter reading: expected Anything, but the readout failed: ReadoutUnavailable: the counter is unavailable",
					"wrong reading: expected 3, but got 2",
					'broken reading: expected "a", but the readout failed: RangeError: Invalid count value: -1',
					`unread file: expected "a", but the readout failed: EncodingError: Unterminated quoted YAML scalar {"module":"Yaml","kind":"Decode","input":"\\"${"a".repeat(199)}…"}`,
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
