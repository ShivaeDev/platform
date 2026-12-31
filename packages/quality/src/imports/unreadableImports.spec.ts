import { expect } from "vitest";
import { importCycles } from "#rules/imports/cycles.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";

ruleStory.it(
	"a repository whose imports cannot be read is refused instead of passing unchecked",
	[
		repositoryHas(
			{ content: '{ "name": "shop" }', path: "package.json" },
			{ content: "packages:\n  - packages/*\n  - !packages/example\n", path: "pnpm-workspace.yaml" },
			{ content: "export const main = 1;\n", path: "src/main.ts" },
		),
	],
	function* ({ refusal, removes, writes }) {
		expect(yield* refusal(importCycles)).toContain("pnpm-workspace.yaml: Unsupported YAML tag '!packages/example'");

		yield* writes({ content: "packages:\n", path: "pnpm-workspace.yaml" });
		expect(yield* refusal(importCycles)).toBe("none");

		yield* removes("src/main.ts");
		expect(yield* refusal(importCycles)).toContain("the import graph covers no modules");
	},
);
