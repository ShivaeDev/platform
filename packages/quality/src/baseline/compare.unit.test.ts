import { describe, expect, it } from "vitest";
import { applyBaseline } from "#baseline/compare.ts";
import { knownRules, violation } from "#test/violations.ts";

describe("applyBaseline", () => {
	it("knows the rules a family reports under its own name and no rule that merely shares its prefix", () => {
		const family = knownRules(["tool"], { families: ["tool"] });
		const checked = applyBaseline(
			[violation({ file: "src/a.ts", rule: "tool/lint/eqeq" })],
			[
				{ count: 1, file: "src/a.ts", rule: "tool/lint/eqeq" },
				{ count: 1, file: "src/a.ts", rule: "tool/format" },
				{ count: 1, file: "src/a.ts", rule: "toolkit/x" },
			],
			family,
		);
		expect({
			baselined: checked.baselined,
			loose: checked.loose.map((loose) => loose.entry.rule),
			stale: checked.stale.map((stale) => stale.entry.rule),
		}).toStrictEqual({ baselined: 1, loose: ["tool/format"], stale: ["toolkit/x"] });
	});
});
