import { Effect } from "effect";
import * as Yaml from "effect/encoding/Yaml";
import { expect } from "vitest";
import { answered } from "#server/answers.ts";
import { atLeast, atMost, lessThan } from "#server/outcomeMatchers.ts";
import { outcomes } from "#server/outcomes.ts";
import { outcomeTable } from "#test/outcomeTable.ts";

outcomeTable.it("one wrong row", [], function* ({ next }) {
	yield* outcomes([
		["first reading", () => next(), 10],
		["second reading", () => next(), 2],
	]);
});

outcomeTable.it("unavailable readout", [], function* ({ next, unavailable }) {
	yield* outcomes([
		["counter reading", () => unavailable(), expect.anything()],
		["later reading", () => next(), 1],
		["wrong reading", () => next(), 3],
		["broken reading", () => "a".repeat(-1), "a"],
		["unread file", () => Effect.fromResult(Yaml.parse(`"${"a".repeat(1000)}`)), "a"],
	]);
});

outcomeTable.it("rows tell their lines in stated order", [], function* ({ next }) {
	yield* outcomes([
		["z reading", () => next(), 10],
		["a reading", () => next(), 2],
		["z reading", () => next(), 0],
	]);
});

outcomeTable.it("nested partial mismatch", [], function* ({ details, next }) {
	yield* next();

	yield* outcomes([["counter details", () => details(), { counter: { reading: { value: 10 } } }]]);
});

for (const [name, bound] of [
	["lessThan", lessThan(1)],
	["atMost", atMost(0)],
	["atLeast", atLeast(2)],
] as const) {
	outcomeTable.it(`${name} mismatch`, [], function* ({ next }) {
		yield* outcomes([["counter reading", () => next(), bound]]);
	});
}

outcomeTable.it("wrong row beside a matching containing matcher", [], function* ({ details, next }) {
	yield* outcomes([
		["counter details", () => details(), expect.objectContaining({ status: "ready" })],
		["first reading", () => next(), 10],
	]);
});

outcomeTable.it("an empty object where something was seen", [], function* ({ details, next }) {
	yield* next();

	yield* outcomes([["counter details", () => details(), { counter: {}, status: "ready" }]]);
});

outcomeTable.it("many wrong fields", [], function* () {
	yield* outcomes([
		[
			"seats",
			[
				{ free: false, row: "A1" },
				{ free: false, row: "A2" },
			],
			[
				{ free: true, row: expect.stringContaining("B") },
				{ free: true, row: "B2" },
			],
		],
	]);
});

outcomeTable.it("a matcher in a longer list", [], function* () {
	yield* outcomes([["rows", ["A1"], [expect.stringContaining("B"), "A2"]]]);
});

outcomeTable.it("a refusal that did not come", [], function* ({ next }) {
	yield* outcomes([
		["bob opens the note", () => "failed with not found", "failed with not found"],
		["bob renames the note", () => Effect.as(next(), "Bob was here"), "failed with not found"],
		["bob deletes the note", () => Effect.asVoid(next()), expect.stringContaining("failed")],
		["bob archives the note", new Map<string, string>().get("bob"), "failed with not found"],
	]);
});

outcomeTable.it("two long texts", [], function* () {
	yield* outcomes([
		[
			"the letter",
			"Dear Ada, your friend Bob opens a new note and writes: buy rye bread",
			"Dear Ada, your friend Bob opens a new note and writes: buy oat milk",
		],
	]);
});

outcomeTable.it("a wrong reading inside a captured body", [], function* ({ next }) {
	yield* answered(
		Effect.gen(function* () {
			expect(yield* next(), "reading").toBe(10);
		}),
	);
});
