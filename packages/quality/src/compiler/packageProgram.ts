import { existsSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { type Checker, type CompilerOptions, JsxEmit, ModuleKind, ModuleResolutionKind, type Program, ScriptTarget } from "@typescript/native/sync";
import { Effect } from "effect";
import type { initializeCompiler } from "#compiler/initialize.ts";
import { remembers } from "#compiler/symbols.ts";
import type { SourceFile } from "#rule.ts";

export interface PackageProgram {
	readonly checker: Checker;
	readonly program: Program;
}

type State = Effect.Success<typeof initializeCompiler>;

const CHECKED = { allowJs: true, jsx: JsxEmit.Preserve, skipLibCheck: true, strict: true, target: ScriptTarget.ESNext, types: [] };

const UNCONFIGURED = {
	customConditions: ["@shivaedev/source"],
	module: ModuleKind.ESNext,
	moduleResolution: ModuleResolutionKind.Bundler,
	resolveJsonModule: true,
};

function nearestConfig(root: string, directory: string): string | undefined {
	const config = join(directory, "tsconfig.json");
	if (existsSync(config)) {
		return config;
	}
	return relative(root, directory) === "" ? undefined : nearestConfig(root, dirname(directory));
}

function resolution({
	allowArbitraryExtensions,
	allowImportingTsExtensions,
	customConditions,
	module,
	moduleResolution,
	moduleSuffixes,
	paths,
	preserveSymlinks,
	resolveJsonModule,
	rootDirs,
}: CompilerOptions) {
	return {
		allowArbitraryExtensions,
		allowImportingTsExtensions,
		customConditions,
		module,
		moduleResolution,
		moduleSuffixes,
		noEmit: true,
		paths,
		preserveSymlinks,
		resolveJsonModule,
		rootDirs,
	};
}

// A program has one set of options, so a package resolves its imports the way its own tsconfig does.
export function packageProgram(state: State) {
	return Effect.fn("Compiler.packageProgram")((root: string, directory: string, files: readonly SourceFile[]) =>
		Effect.acquireRelease(
			Effect.sync(() => {
				const config = nearestConfig(root, join(root, directory));
				const options = config === undefined ? UNCONFIGURED : resolution(state.api.parseConfigFile(config).options);
				const program = state.api.createProgram(
					files.map((file) => join(root, file.path)),
					{ ...options, ...CHECKED },
				);
				return { checker: remembers(state.api, program.getProject().checker), program };
			}),
			({ program }) => Effect.sync(() => program.dispose()),
		),
	);
}
