import { dirname, join } from "node:path";
import ts from "typescript";

export interface Project {
	readonly cache: ts.ModuleResolutionCache;
	readonly options: ts.CompilerOptions;
}

const CONFIG = "tsconfig.json";

const UNCONFIGURED: ts.CompilerOptions = {
	allowJs: true,
	customConditions: ["@shivaedev/source"],
	module: ts.ModuleKind.ESNext,
	moduleResolution: ts.ModuleResolutionKind.Bundler,
	resolveJsonModule: true,
};

// tsc reports a tsconfig it cannot read, so resolution goes on with the options that could be read.
function projectAt(root: string, config: string | undefined): Project {
	const options =
		config === undefined
			? UNCONFIGURED
			: (ts.getParsedCommandLineOfConfigFile(config, {}, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => undefined })?.options ?? {});
	return { cache: ts.createModuleResolutionCache(root, (file) => file, options), options };
}

function nearestConfig(root: string, folder: string): string | undefined {
	const candidate = join(folder, CONFIG);
	if (ts.sys.fileExists(candidate)) {
		return candidate;
	}
	return folder === root || folder === dirname(folder) ? undefined : nearestConfig(root, dirname(folder));
}

function memo<TKey, TValue>(compute: (key: TKey) => TValue): (key: TKey) => TValue {
	const known = new Map<TKey, TValue>();
	return (key) => {
		const value = known.get(key) ?? compute(key);
		known.set(key, value);
		return value;
	};
}

// The programs of the story rules and of custom rules still run on the old compiler and resolve a file's imports as its nearest tsconfig.json says.
export function projectsFor(root: string): (file: string) => Project {
	const projectOf = memo((config: string | undefined) => projectAt(root, config));
	const configAt = memo((folder: string) => nearestConfig(root, folder));
	return (file) => projectOf(configAt(dirname(file)));
}
