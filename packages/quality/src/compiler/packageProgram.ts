import { join, relative, sep } from "node:path";
import {
	type API,
	type Checker,
	type CompilerOptions,
	JsxEmit,
	ModuleKind,
	ModuleResolutionKind,
	type Program,
	ScriptTarget,
} from "@typescript/native/sync";
import { Effect, FileSystem, Option } from "effect";
import type { initializeCompiler } from "#compiler/initialize.ts";
import type { SourceFile } from "#rule.ts";

export interface PackageProgram {
	readonly api: API;
	readonly checker: Checker;
	readonly program: Program;
}

type State = Effect.Success<typeof initializeCompiler>;

const CHECKED = { allowJs: true, jsx: JsxEmit.Preserve, skipLibCheck: true, strict: true, target: ScriptTarget.ESNext };

const UNCONFIGURED = {
	customConditions: ["@shivaedev/source"],
	module: ModuleKind.ESNext,
	moduleResolution: ModuleResolutionKind.Bundler,
	resolveJsonModule: true,
	types: [],
};

const nearestConfig = Effect.fn("Compiler.nearestConfig")(function* (root: string, directory: string) {
	const files = yield* FileSystem.FileSystem;
	const folders = relative(root, directory).split(sep).filter(Boolean);
	const candidates = Array.from({ length: folders.length + 1 }, (_, level) => join(directory, "../".repeat(level), "tsconfig.json"));
	return yield* Effect.findFirst(candidates, (config) => files.exists(config));
});

function resolution({
	allowArbitraryExtensions,
	allowImportingTsExtensions,
	configFilePath,
	customConditions,
	module,
	moduleResolution,
	moduleSuffixes,
	paths,
	preserveSymlinks,
	resolveJsonModule,
	rootDirs,
	types = [],
}: CompilerOptions) {
	return {
		allowArbitraryExtensions,
		allowImportingTsExtensions,
		configFilePath,
		customConditions,
		module,
		moduleResolution,
		moduleSuffixes,
		noEmit: true,
		paths,
		preserveSymlinks,
		resolveJsonModule,
		rootDirs,
		types,
	};
}

// A program has one set of options, so a package resolves its imports and loads its ambient types the way its own tsconfig does.
export function packageProgram({ api }: State) {
	return Effect.fn("Compiler.packageProgram")(function* (root: string, directory: string, files: readonly SourceFile[]) {
		const config = yield* nearestConfig(root, join(root, directory));
		const paths = files.map((file) => join(root, file.path));
		return yield* Effect.acquireRelease(
			Effect.sync((): PackageProgram => {
				const options = Option.match(config, { onNone: () => UNCONFIGURED, onSome: (path) => resolution(api.parseConfigFile(path).options) });
				const program = api.createProgram(paths, { ...options, ...CHECKED });
				return { api, checker: program.getProject().checker, program };
			}),
			({ program }) => Effect.sync(() => program.dispose()),
		);
	});
}
