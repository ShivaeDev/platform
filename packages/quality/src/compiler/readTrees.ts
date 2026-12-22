import type { SourceFile as Tree } from "@typescript/native/ast";
import { Effect } from "effect";
import { Compiler } from "#compiler/service.ts";
import type { SourceFile } from "#rule.ts";

const TOGETHER = 200;

// The files are read in groups, so a run never holds the trees of every source at once.
export const readTrees = Effect.fn("Compiler.readTrees")(function* <TValue>(
	files: readonly SourceFile[],
	read: (file: SourceFile, tree: Tree) => TValue,
) {
	const compiler = yield* Compiler;
	const values: TValue[] = [];
	for (let start = 0; start < files.length; start += TOGETHER) {
		for (const [file, tree] of yield* compiler.sourceTrees(files.slice(start, start + TOGETHER))) {
			values.push(read(file, tree));
		}
	}
	return values;
});
