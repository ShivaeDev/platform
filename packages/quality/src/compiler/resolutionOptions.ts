import { join } from "node:path";
import { type API, type CompilerOptions, ModuleKind, ModuleResolutionKind } from "@typescript/native/sync";

const UNCONFIGURED = {
	customConditions: ["@shivaedev/source"],
	module: ModuleKind.ESNext,
	moduleResolution: ModuleResolutionKind.Bundler,
	resolveJsonModule: true,
	types: [],
};

function resolution({
	allowArbitraryExtensions,
	allowImportingTsExtensions,
	configFilePath,
	customConditions,
	module,
	moduleResolution,
	moduleSuffixes,
	paths,
	pathsBasePath,
	preserveSymlinks,
	resolveJsonModule,
	rootDirs,
	types = [],
}: CompilerOptions & { readonly pathsBasePath?: string }) {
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
		pathsBasePath,
		preserveSymlinks,
		resolveJsonModule,
		rootDirs,
		types,
	};
}

// A file's imports resolve the way the tsconfig.json closest to it says; `folder` is where that file lies.
export function resolutionOptions(api: API, root: string, folder: string | undefined) {
	return folder === undefined ? UNCONFIGURED : resolution(api.parseConfigFile(join(root, folder, "tsconfig.json")).options);
}
