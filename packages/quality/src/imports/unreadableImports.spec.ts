import { importCycles } from "#rules/imports/cycles.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

ruleStory.it(
	"a repository whose imports cannot be read is refused instead of passing unchecked",
	[
		repositoryHas(
			{ content: '{ "name": "shop" }', path: "package.json" },
			{ content: "packages:\n  - packages/*\n  - !packages/example\n", path: "pnpm-workspace.yaml" },
			{ content: "export const main = 1;\n", path: "src/main.ts" },
		),
	],
	function* ({ checkOutcome, failureMessage, removes, writes }) {
		yield* assertThat(yield* checkOutcome(importCycles, []), (actual) => actual.toBe("failed"));
		yield* assertThat(yield* failureMessage(), (actual) => actual.toContain("pnpm-workspace.yaml: Unsupported YAML tag '!packages/example'"));

		yield* writes({ content: "packages:\n", path: "pnpm-workspace.yaml" });
		yield* assertThat(yield* checkOutcome(importCycles, []), (actual) => actual.toBe("passed"));

		yield* removes("src/main.ts");
		yield* assertThat(yield* checkOutcome(importCycles, []), (actual) => actual.toBe("failed"));
		yield* assertThat(yield* failureMessage(), (actual) => actual.toContain("the import graph covers no modules"));
	},
);
