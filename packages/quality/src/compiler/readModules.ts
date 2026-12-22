import { Effect } from "effect";
import type { PackageProgram } from "#compiler/packageProgram.ts";
import { askNames, type ProgramFile } from "#compiler/programFiles.ts";
import { Compiler } from "#compiler/service.ts";
import type { SourceFile } from "#rule.ts";

const TOGETHER = 200;

// The files are bound in groups, so a run never holds the symbols of every source at once.
export const readModules = Effect.fn("Compiler.readModules")(function* <TValue>(
	files: readonly SourceFile[],
	read: (files: readonly ProgramFile[], compiled: PackageProgram) => readonly TValue[],
) {
	const compiler = yield* Compiler;
	const values: TValue[] = [];
	for (let start = 0; start < files.length; start += TOGETHER) {
		const found = yield* Effect.scoped(
			Effect.map(compiler.moduleProgram(files.slice(start, start + TOGETHER)), (bound) => {
				askNames(bound.compiled, bound.files);
				return read(bound.files, bound.compiled);
			}),
		);
		values.push(...found);
	}
	return values;
});
