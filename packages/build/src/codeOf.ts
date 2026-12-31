import type { Rollup } from "vite";

interface Script {
	readonly entry: boolean;
	readonly imports: readonly string[];
	readonly names: readonly string[];
}

export type Scripts = ReadonlyMap<string, Script>;

export function scriptsOf(bundle: Rollup.OutputBundle): Scripts {
	return new Map(
		Object.values(bundle).flatMap((chunk) =>
			chunk.type === "chunk"
				? [
						[
							chunk.fileName,
							{ entry: chunk.isEntry, imports: chunk.imports, names: Object.values(chunk.modules).flatMap((each) => each.renderedExports) },
						] as const,
					]
				: [],
		),
	);
}

function reachedFrom(scripts: Scripts, start: readonly string[]): ReadonlySet<string> {
	const reached = new Set(start);
	for (const file of reached) {
		for (const each of scripts.get(file)?.imports ?? []) {
			reached.add(each);
		}
	}
	return reached;
}

// The files that a page's code is in, without those that the app starts with. The names of pages are unique in an app.
export function codeOf(scripts: Scripts, name: string): readonly string[] {
	const files = [...scripts];
	const start = reachedFrom(
		scripts,
		files.flatMap(([file, { entry }]) => (entry ? [file] : [])),
	);
	const own = files.flatMap(([file, { names }]) => (names.includes(name) && !start.has(file) ? [file] : []));
	return [...reachedFrom(scripts, own)].filter((file) => !start.has(file)).map((file) => `/${file}`);
}
