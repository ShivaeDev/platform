import { Effect } from "effect";
import { Compiler } from "#compiler/service.ts";
import { importGraph } from "#imports/graph.ts";
import { packageOf } from "#imports/workspace.ts";
import { defineRule } from "#rule.ts";
import { functionCopies } from "#rules/functionCopies.ts";

// A migration keeps the code it ran with, also when the code it was copied from moves on.
const MIGRATIONS = /(?:^|\/)migrat(?:e|ions)\//u;

export const duplicateFunction = defineRule({
	check: Effect.fn("DuplicateFunction.check")(function* (inputs) {
		const compiler = yield* Compiler;
		const { packages } = yield* importGraph(inputs);
		const trees = yield* compiler.sourceTrees(inputs.sources.filter(({ path }) => !MIGRATIONS.test(path)));
		const copies = functionCopies(new Map([...trees].map(([{ path }, tree]) => [path, tree])), (file) => packageOf(packages, file)?.directory ?? "");
		return copies.flatMap((places) => {
			const lines = places.map(({ file, tree, written }) => ({
				file,
				line: tree.getLineAndCharacterOfPosition(written.getStart(tree)).line + 1,
			}));
			const [first] = lines;
			return first === undefined
				? []
				: lines
						.filter(({ file }) => file !== first.file)
						.map((copy) => ({
							...copy,
							message: `Repeats the function at ${first.file}:${first.line}; at most the names of its own parameters and variables differ. Keep one in a file that both places import, and delete the other.`,
						}));
		});
	}),
	description:
		"No two files of one package hold the same function of about four lines or more, also when its own parameters and variables have other names. A function that uses what its own file declares is no copy. Migrations keep their copies.",
	id: "code/duplicate-function",
});
