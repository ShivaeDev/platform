import { join } from "node:path";
import { type API, type Checker, JsxEmit, type Program, ScriptTarget } from "@typescript/native/sync";
import { Effect } from "effect";
import type { initializeCompiler } from "#compiler/initialize.ts";
import { nearestHolding } from "#compiler/nearestHolding.ts";
import { resolutionOptions } from "#compiler/resolutionOptions.ts";
import type { SourceFile } from "#rule.ts";

export interface PackageProgram {
	readonly api: API;
	readonly checker: Checker;
	readonly program: Program;
}

const CHECKED = { allowJs: true, jsx: JsxEmit.Preserve, skipLibCheck: true, strict: true, target: ScriptTarget.ESNext };

// A program has one set of options, so a package resolves its imports and loads its ambient types the way its own tsconfig does.
export function packageProgram(state: Effect.Success<typeof initializeCompiler>) {
	const { api } = state;
	return Effect.fn("Compiler.packageProgram")(function* (root: string, directory: string, files: readonly SourceFile[]) {
		const configured = yield* nearestHolding(root, "tsconfig.json", [directory]);
		const paths = files.map((file) => join(root, file.path));
		return yield* Effect.acquireRelease(
			Effect.sync((): PackageProgram => {
				const program = api.createProgram(paths, { ...resolutionOptions(api, root, configured(directory)), ...CHECKED });
				return { api, checker: program.getProject().checker, program };
			}),
			({ program }) =>
				Effect.sync(() => {
					state.previous?.dispose();
					state.previous = program;
				}),
		);
	});
}
