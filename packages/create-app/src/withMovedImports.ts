import { basename } from "node:path";
import { type FrameworkImport, frameworkImports } from "#frameworkImports.ts";
import type { FrameworkModules } from "#installedFramework.ts";

interface Releases {
	readonly after: FrameworkModules;
	readonly before: FrameworkModules;
}

// Two modules can export one name, so the one that has most of what the old module had is where it moved. A tie is left to the reader.
function homeOf(name: string, module: string, { after, before }: Releases) {
	if (after.get(module)?.exports.has(name) === true) {
		return module;
	}
	const neighbours = before.get(module)?.exports ?? new Set();
	const exporting = [...after].filter(([, { exports }]) => exports.has(name));
	const sameFile = exporting.filter(([path]) => basename(path) === basename(module));
	const [best, second] = (sameFile.length > 0 ? sameFile : exporting)
		.map(([path, { exports }]) => ({ path, shared: neighbours.intersection(exports).size }))
		.sort((left, right) => right.shared - left.shared);
	return best !== undefined && best.shared !== second?.shared ? best.path : undefined;
}

function rewritten({ module, statement }: FrameworkImport, homes: ReadonlyMap<string, string>) {
	const list = /^(?<start>[^{]*)\{(?<entries>[^}]*)\}/u.exec(statement)?.groups;
	const [only, ...others] = new Set(homes.values());
	if (only !== undefined && others.length === 0) {
		return statement.replace(`"${module}"`, `"${only}"`);
	}
	const entries = (list?.entries ?? "")
		.split(",")
		.map((entry) => entry.trim())
		.filter(Boolean);
	const byHome = Map.groupBy(entries, (entry) => homes.get(/^(?:type\s+)?(?<name>\w+)/u.exec(entry)?.groups?.name ?? "") ?? module);
	return [...byHome].map(([home, names]) => `${list?.start ?? ""}{ ${names.join(", ")} } from "${home}"`).join(";\n");
}

export function withMovedImports(source: string, releases: Releases) {
	const moves = new Map<string, string>();
	const gone: { readonly module: string; readonly name: string }[] = [];
	let moved = source;
	for (const found of frameworkImports(source)) {
		const homes = new Map<string, string>();
		for (const name of found.names) {
			const home = homeOf(name, found.module, releases);
			homes.set(name, home ?? found.module);
			if (home === undefined && releases.before.get(found.module)?.exports.has(name) === true) {
				gone.push({ module: found.module, name });
			}
			if (home !== undefined && home !== found.module) {
				moves.set(`${name} from ${found.module}`, home);
			}
		}
		if ([...homes.values()].some((home) => home !== found.module)) {
			moved = moved.replace(found.statement, () => rewritten(found, homes));
		}
	}
	return { gone, moves, source: moved };
}
