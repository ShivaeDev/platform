import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { sharedTreesRun } from "#test/sharedTreesRun.ts";

sharedTreesRun.it(
	"a type-checking rule parses its own before the shared trees exist, and the run drops them at its end",
	[],
	function* ({ runs, treeAfterRun, typedTree }) {
		yield* runs();

		yield* outcomes([
			["tree the type-checking rule reads", () => typedTree(), "a tree of its own"],
			["tree after the run", () => treeAfterRun(), "a new tree"],
		]);
	},
);
