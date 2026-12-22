import { dirname, join, relative } from "node:path";
import ts from "typescript";

export interface Project {
	readonly cache: ts.ModuleResolutionCache;
	readonly files: ReadonlySet<string>;
	readonly options: ts.CompilerOptions;
	readonly typesCache: ts.ModuleResolutionCache;
	readonly typesOptions: ts.CompilerOptions;
}

interface ParsedProject {
	readonly files: ReadonlySet<string>;
	readonly key: string;
	readonly options: ts.CompilerOptions;
	readonly references: readonly string[];
}

const CONFIG = "tsconfig.json";

function resolutionOptions(options: ts.CompilerOptions, declarations: boolean): ts.CompilerOptions {
	return {
		...options,
		noDtsResolution: !declarations,
	};
}

function projectOf(root: string, parsed: ParsedProject | undefined): Project {
	const options = parsed?.options ?? {
		allowJs: true,
		customConditions: ["@shivaedev/source"],
		module: ts.ModuleKind.ESNext,
		moduleResolution: ts.ModuleResolutionKind.Bundler,
		resolveJsonModule: true,
	};
	const runtime = resolutionOptions(options, false);
	const types = resolutionOptions(options, true);
	return {
		cache: ts.createModuleResolutionCache(root, (file) => file, runtime),
		files: parsed?.files ?? new Set(),
		options: runtime,
		typesCache: ts.createModuleResolutionCache(root, (file) => file, types),
		typesOptions: types,
	};
}

// tsc reports a tsconfig it cannot read, so resolution goes on with the options that could be read.
function parse(path: string): ParsedProject {
	const parsed = ts.getParsedCommandLineOfConfigFile(path, {}, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => undefined });
	return {
		files: new Set(parsed?.fileNames ?? []),
		key: path,
		options: parsed?.options ?? {},
		references: (parsed?.projectReferences ?? []).map((reference) => ts.resolveProjectReferencePath(reference)),
	};
}

function nearestConfig(root: string, folder: string): string | undefined {
	for (let directory = folder; !relative(root, directory).startsWith(".."); directory = dirname(directory)) {
		const candidate = join(directory, CONFIG);
		if (ts.sys.fileExists(candidate)) {
			return candidate;
		}
		if (directory === root) {
			return undefined;
		}
	}
	return undefined;
}

function memo<TValue>(compute: (key: string) => TValue): (key: string) => TValue {
	const known = new Map<string, TValue>();
	return (key) => {
		const value = known.get(key) ?? compute(key);
		known.set(key, value);
		return value;
	};
}

// A file resolves with the options of the project that includes it: the nearest tsconfig.json, or a project it references.
export function projectsFor(root: string): (file: string) => Project {
	const parsedAt = memo(parse);
	function withReferences(path: string, seen: Set<string>): readonly ParsedProject[] {
		if (seen.has(path)) {
			return [];
		}
		seen.add(path);
		const project = parsedAt(path);
		return [project, ...project.references.flatMap((reference) => withReferences(reference, seen))];
	}
	const configAt = memo((folder) => nearestConfig(root, folder));
	const familyAt = memo((config) => withReferences(config, new Set()));
	const projects = new Map<string, Project>();
	return (file) => {
		const config = configAt(dirname(file));
		const owner = config === undefined ? undefined : (familyAt(config).find((candidate) => candidate.files.has(file)) ?? parsedAt(config));
		const key = owner?.key ?? "";
		const project = projects.get(key) ?? projectOf(root, owner);
		projects.set(key, project);
		return project;
	};
}
