import { posix } from "node:path";
import { ModuleDetectionKind, ScriptTarget } from "@typescript/native/sync";
import { Effect } from "effect";
import type { initializeCompiler } from "#compiler/initialize.ts";
import type { PackageProgram } from "#compiler/packageProgram.ts";
import { sourceTrees, virtualPath } from "#compiler/sourceTrees.ts";
import type { SourceFile } from "#rule.ts";

export interface ModuleLink {
	readonly from: string;
	readonly specifier: string;
	readonly to: string;
}

const OPTIONS = {
	allowJs: true,
	moduleDetection: ModuleDetectionKind.Legacy,
	noEmit: true,
	noLib: true,
	target: ScriptTarget.ESNext,
	types: [],
};

// The files bind together over the links the caller names, and every other import stays unresolved, so no installed library is read.
// The program lives as long as the compiler, because everything it answers about is read through it.
export function linkedProgram(state: Effect.Success<typeof initializeCompiler>) {
	const { api } = state;
	const shared = sourceTrees(state);
	return Effect.fn("Compiler.linkedProgram")(function* (files: readonly SourceFile[], links: readonly ModuleLink[]) {
		const trees = yield* shared(files);
		const entries = new Map(
			links.map(({ from, specifier, to }) => {
				const containingDirectory = posix.dirname(`/${from}`);
				return [`${containingDirectory}:${specifier}`, { containingDirectory, moduleName: specifier, result: { resolvedFileName: `/${to}` } }];
			}),
		);
		const moduleResolver = api.createModuleResolver(OPTIONS, { moduleResolutions: { entries: [...entries.values()], fallback: "unresolved" } });
		const bound = [...trees.keys()];
		const snapshot = api.createSnapshot({
			createPrograms: [{ compilerOptions: OPTIONS, options: { moduleResolver }, rootFiles: bound.map(virtualPath) }],
			fileSystem: { files: Object.fromEntries(bound.map((file) => [virtualPath(file), file.text])), kind: "layer" },
		});
		const [program] = snapshot.operation.createdPrograms;
		const compiled: PackageProgram = { api, checker: program.getProject().checker, program };
		return { compiled, trees: new Map([...trees].map(([file, tree]) => [file.path, tree])) };
	});
}
