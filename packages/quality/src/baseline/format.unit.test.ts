import { describe, expect, it } from "vitest";
import { decodeBaseline, encodeBaseline } from "#baseline/format.ts";

describe("a baseline file", () => {
	it("holds one entry per line, sorted by path and then rule, and reads back with every field", () => {
		const reason = "Dynamic rows need a schema supplied by the caller.";
		const boundary = { count: 3, deep: 0, file: "src/a.ts", reason, rule: "effect/boundary" };
		const lines = { count: 230, file: "src/a.ts", rule: "structure/max-lines" };
		const longer = { count: 262, file: "src/b.ts", rule: "structure/max-lines" };

		const written = encodeBaseline([longer, lines, boundary]);

		expect(written).toBe(
			`{"path":"src/a.ts","rule":"effect/boundary","count":3,"deep":0,"reason":"${reason}"}\n`
				+ '{"path":"src/a.ts","rule":"structure/max-lines","count":230}\n{"path":"src/b.ts","rule":"structure/max-lines","count":262}\n',
		);
		expect(decodeBaseline(written)).toStrictEqual({ _tag: "Valid", value: [boundary, lines, longer] });
	});

	it.for([
		["a merge conflict", "<<<<<<< HEAD", "line 3:"],
		["a repeated entry", '{"path":"src/z.ts","rule":"local/todo","count":2}', "line 3: repeats the entry for local/todo in src/z.ts"],
		["a count of zero", '{"path":"src/a.ts","rule":"local/todo","count":0}', "line 3: count"],
		["a misspelled field", '{"path":"src/a.ts","rule":"local/todo","count":1,"reasn":"Kept."}', "line 3: reasn"],
		[
			"a deep share over its count",
			'{"path":"src/a.ts","rule":"effect/boundary","count":1,"deep":2}',
			"line 3: records 2 deep findings of a count of 1",
		],
	] as const)("refuses %s and names its line", ([, line, issue]) => {
		expect(decodeBaseline(`{"path":"src/z.ts","rule":"local/todo","count":1}\n\n${line}\n`)).toStrictEqual({
			_tag: "Invalid",
			issues: expect.arrayContaining([expect.stringContaining(issue)]),
		});
	});
});
