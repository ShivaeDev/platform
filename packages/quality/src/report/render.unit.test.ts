import { describe, expect, it } from "vitest";
import { evaluate } from "#engine/evaluate.ts";
import { type ReportContext, render } from "#report/render.ts";
import { knownRules, violation } from "#test/violations.ts";

const known = knownRules(["local/fixed", "local/todo", "structure/max-lines"], { unregistrable: ["local/fixed"] });

function context(overrides: Partial<ReportContext> = {}): ReportContext {
	return {
		alone: false,
		checked: 12,
		configFile: "quality.config.ts",
		descriptions: new Map([["structure/max-lines", "Keep each module to one job.\n\nGenerated files are exempt."]]),
		rules: known,
		...overrides,
	};
}

function long(file: string, lines: number) {
	return violation({ count: lines - 150, file, message: `${lines} lines exceeds the 150-line limit.`, rule: "structure/max-lines", threshold: 150 });
}

describe("render", () => {
	it("groups errors by rule, states the rule's guidance once and locates each violation", () => {
		const text = render(
			evaluate([long("src/b.ts", 200), violation({ file: "src/a.ts", line: 3, rule: "local/fixed" }), long("src/a.ts", 160)], [], [], known),
			context(),
		);
		expect(text).toBe(
			[
				"error local/fixed (1)\n  src/a.ts:3  local/fixed in src/a.ts",
				[
					"error structure/max-lines (2)",
					"  Keep each module to one job.",
					"  src/a.ts  160 lines exceeds the 150-line limit.",
					"  src/b.ts  200 lines exceeds the 150-line limit.",
				].join("\n"),
				"quality: failed with 3 errors. 12 source files checked.",
				"`quality lint --rule <id>` checks one rule and says what it accepts.",
			].join("\n\n"),
		);
	});

	it("says once what several findings have in common, and where in each file", () => {
		function deep(file: string, line: number, message: string) {
			return violation({ file, line, message, rule: "local/todo" });
		}
		const findings = [
			...[3, 4, 5, 9].map((line) => deep("src/a.ts", line, "Too deep. Extract a function.")),
			deep("src/a.ts", 7, "Too wide. Extract a function."),
			deep("src/b.ts", 1, "Too long. Split it."),
			deep("src/c.ts", 2, "Too old."),
			deep("src/d.ts", 2, "Too old."),
		];
		expect(render(evaluate(findings, [], [], known), context()).split("\n\n")[0]).toBe(
			[
				"error local/todo (8)",
				"  Extract a function.",
				"    src/a.ts:3-5, 9  Too deep.",
				"    src/a.ts:7  Too wide.",
				"  src/b.ts:1  Too long. Split it.",
				"  Too old.",
				"    src/c.ts:2",
				"    src/d.ts:2",
			].join("\n"),
		);
	});

	it("says what a rule accepts and how to except a file for good when that rule is checked alone", () => {
		const text = render(evaluate([long("src/a.ts", 160)], [], [], known), context({ alone: true }));
		expect(text).toBe(
			[
				[
					"error structure/max-lines (1)",
					"  Keep each module to one job.",
					"  Generated files are exempt.",
					"  src/a.ts  160 lines exceeds the 150-line limit.",
					'  For a permanent exception, add to exceptions in quality.config.ts: {"files":["src/a.ts"],"reason":"Explain why this exception is permanent.","rules":["structure/max-lines"]}.',
				].join("\n"),
				"quality: failed with 1 error. 12 source files checked.",
			].join("\n\n"),
		);
	});

	it("tells how to carry debt along when a baselined file moved", () => {
		const outcome = evaluate([long("src/new.ts", 160)], [], [{ count: 10, file: "src/old.ts", rule: "structure/max-lines" }], known);
		expect(render(outcome, context())).toContain("For moved files, carry their existing debt with `quality baseline prune`.");
	});

	it("sends the author to the fixes of Biome when a finding is one of its own", () => {
		function closing(rule: string) {
			return render(evaluate([violation({ file: "src/a.ts", rule })], [], [], known), context())
				.split("\n\n")
				.slice(2);
		}
		expect(closing("biome/lint/style/useConst")).toStrictEqual([
			"`quality fix` repairs what Biome can.",
			"`quality lint --rule <id>` checks one rule and says what it accepts.",
		]);
		expect(closing("biome/plugin")).toStrictEqual(["`quality lint --rule <id>` checks one rule and says what it accepts."]);
	});

	it("ends a pass without the hint to record findings again", () => {
		expect(render(evaluate([], [], [], known), context())).not.toContain("quality baseline write");
	});

	it("notes when a baselined file got worse", () => {
		const text = render(evaluate([long("src/big.ts", 420)], [], [{ count: 250, file: "src/big.ts", rule: "structure/max-lines" }], known), context());
		expect(text).toContain("  src/big.ts is over its baseline: 270 against 250 baselined.");
	});

	it("lists stale entries with what to do about them, and notes loose ones without failing", () => {
		const outcome = evaluate(
			[],
			[{ file: "src/a.ts", reason: "Kept.", rule: "local/todo", subject: "legacy" }],
			[
				{ count: 2, file: "src/gone.ts", rule: "structure/max-lines" },
				{ count: 1, file: "src/a.ts", rule: "local/typo" },
			],
			known,
		);
		expect(render(outcome, context())).toBe(
			[
				"error quality-baseline.jsonl: 1 stale entry\n  Drop unknown rules with `quality baseline prune`.\n  local/typo src/a.ts names no known rule.",
				"note quality-baseline.jsonl: 1 stale entry\n  These pass. Lower them with `quality baseline prune`.\n  structure/max-lines src/gone.ts has no violations left.",
				"error quality.config.ts exceptions: 1 stale entry\n  Every registered exception must still apply. Remove the entries whose exception is gone.\n  local/todo src/a.ts (legacy) matches no violation.",
				"quality: failed with 2 stale entries. 12 source files checked.",
			].join("\n\n"),
		);
	});

	it("counts what the baseline and registry hide", () => {
		const outcome = evaluate(
			[long("src/a.ts", 151), long("src/b.ts", 151)],
			[{ file: "src/a.ts", reason: "Generated.", rule: "structure/max-lines" }],
			[{ count: 1, file: "src/b.ts", rule: "structure/max-lines" }],
			known,
		);
		expect(render(outcome, context({ checked: 1 }))).toBe(
			"quality: passed. 1 source file checked; 1 baselined and 1 registered violations not shown.",
		);
	});
});
