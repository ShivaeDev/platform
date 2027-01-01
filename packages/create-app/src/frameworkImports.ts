import { words } from "#installedFramework.ts";

const IMPORT = /\b(?<start>(?:import|export)\s+)(?<names>[^;"]*?)(?<middle>\s*from\s*")(?<module>@shivaedev\/[^"]+)"/gu;

export interface FrameworkImport {
	readonly module: string;
	readonly names: readonly string[];
	readonly statement: string;
}

function importedNames(clause: string) {
	const listed = /\{(?<entries>[^}]*)\}/u.exec(clause)?.groups?.entries ?? "";
	return listed.split(",").flatMap((entry) => words(entry.replace(/^\s*type\s+(?=\w)/u, "")).slice(0, 1));
}

export function frameworkImports(source: string): readonly FrameworkImport[] {
	return [...source.matchAll(IMPORT)].map(({ 0: statement, groups }) => ({
		module: groups?.module ?? "",
		names: importedNames(groups?.names ?? ""),
		statement,
	}));
}
