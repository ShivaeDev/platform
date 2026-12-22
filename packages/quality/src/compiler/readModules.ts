import { Effect } from "effect";
import type { PackageProgram } from "#compiler/packageProgram.ts";
import { type ProgramFile, programFiles } from "#compiler/programFiles.ts";
import { Compiler } from "#compiler/service.ts";
import type { SourceFile } from "#rule.ts";

const TOGETHER = 200;

// The files are bound in groups, so a run never holds the trees of every source at once.
export const readModules = Effect.fn("Compiler.readModules")(function* <TValue>(
	root: string,
	files: readonly SourceFile[],
	read: (files: readonly ProgramFile[], compiled: PackageProgram) => readonly TValue[],
) {
	const compiler = yield* Compiler;
	const values: TValue[] = [];
	for (let start = 0; start < files.length; start += TOGETHER) {
		const group = files.slice(start, start + TOGETHER);
		const found = yield* Effect.scoped(
			Effect.map(compiler.moduleProgram(root, group), (compiled) => read(programFiles(compiled, root, group), compiled)),
		);
		values.push(...found);
	}
	return values;
});
