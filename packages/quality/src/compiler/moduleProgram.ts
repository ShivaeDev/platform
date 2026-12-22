import { ModuleDetectionKind, ScriptTarget } from "@typescript/native/sync";
import { Effect } from "effect";
import type { initializeCompiler } from "#compiler/initialize.ts";
import type { PackageProgram } from "#compiler/packageProgram.ts";
import { sourceTrees, virtualPath } from "#compiler/sourceTrees.ts";
import type { SourceFile } from "#rule.ts";

// The compiler parses an .mjs, .cjs, .mts or .cts file in another way unless detection is legacy, and then does not take the shared tree.
const OPTIONS = {
	allowJs: true,
	moduleDetection: ModuleDetectionKind.Legacy,
	noEmit: true,
	noResolve: true,
	target: ScriptTarget.ESNext,
	types: [],
};

const BARE = { ...OPTIONS, noLib: true };

const BROWSER = { ...OPTIONS, lib: ["lib.esnext.d.ts", "lib.dom.d.ts"] };

// Each module binds on its own: local names resolve, and an import stays unresolved, which leaves its specifier to name the module.
// The program reads the texts the shared trees were made from, so a file someone edits during the run cannot part the two.
export function moduleProgram(state: Effect.Success<typeof initializeCompiler>) {
	const { api } = state;
	const shared = sourceTrees(state);
	return Effect.fn("Compiler.moduleProgram")(function* (files: readonly SourceFile[], globals: "browser" | "none" = "none") {
		const trees = [...(yield* shared(files))].map(([file, tree]) => ({ file, tree }));
		const snapshot = yield* Effect.acquireRelease(
			Effect.sync(() =>
				api.createSnapshot({
					createPrograms: [{ compilerOptions: globals === "browser" ? BROWSER : BARE, rootFiles: trees.map(({ file }) => virtualPath(file)) }],
					fileSystem: { files: Object.fromEntries(trees.map(({ file }) => [virtualPath(file), file.text])), kind: "layer" },
				}),
			),
			(created) => Effect.sync(() => created.dispose()),
		);
		const [program] = snapshot.operation.createdPrograms;
		const compiled: PackageProgram = { api, checker: program.getProject().checker, program };
		return { compiled, files: trees.map(({ file, tree }) => ({ path: file.path, tree })) };
	});
}
