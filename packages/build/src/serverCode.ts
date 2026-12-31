import { Cache, Effect, Option, Path } from "effect";
import { packageScopeOf } from "#packageScope.ts";

export interface BundleModule {
	readonly builtin: boolean;
	readonly imports: readonly string[];
	readonly taken: readonly string[] | undefined;
}

export interface BundleGraph {
	readonly entries: readonly string[];
	readonly modules: ReadonlyMap<string, BundleModule>;
}

interface Place {
	readonly folders: readonly string[];
	readonly importedAs: string;
	readonly shown: string;
}

const LAST_LINE = "The browser reaches a defined module through its generated client in src/generated and imports no server code.";

function importName(specifier: string): string {
	return specifier.replace(/\.[jt]sx?$/u, "");
}

const placesUnder = Effect.fn("Build.placesUnder")(function* (root: string) {
	const path = yield* Path.Path;
	const scopes = yield* Cache.make({
		capacity: Number.POSITIVE_INFINITY,
		lookup: (folder: string) => packageScopeOf(path.join(folder, "package.json")),
	});
	return Effect.fnUntraced(function* (id: string) {
		const scope = path.isAbsolute(id) ? yield* Cache.get(scopes, path.dirname(id)) : Option.none();
		if (Option.isNone(scope)) {
			const place: Place = { folders: [], importedAs: importName(id), shown: id.replace(/^__vite-browser-external:/u, "") };
			return place;
		}
		const { directory, manifest } = scope.value;
		const file = path.relative(directory, id);
		const underRoot = path.relative(root, id);
		const isInstalled = underRoot.startsWith("..") || underRoot.split(path.sep).includes("node_modules");
		const place: Place = {
			folders: path.dirname(file).split(path.sep),
			importedAs: importName(`${manifest.name}/${file.replace(/^(?:dist|src)[\\/]/u, "")}`),
			shown: isInstalled ? `${manifest.name}/${file}` : underRoot,
		};
		return place;
	});
});

function chainTo(id: string, importers: ReadonlyMap<string, string | undefined>): readonly string[] {
	const importer = importers.get(id);
	return importer === undefined ? [id] : [...chainTo(importer, importers), id];
}

function reasonOf({ builtin, taken = ["query"] }: BundleModule, { folders }: Place, imported: readonly string[]): string | undefined {
	if (builtin) {
		return "a Node builtin";
	}
	if (imported.includes("@shivaedev/contract/defineModule")) {
		return "a module file: it calls defineModule";
	}
	if (imported.includes("@shivaedev/contract/operation") && (taken.includes("query") || taken.includes("command"))) {
		return "an operation file: it defines a query or a command";
	}
	return folders.includes("server") ? "under a server/ folder" : undefined;
}

// Effect's own index re-exports modules that import effect/sql, which tree shaking drops, so only an importer outside Effect counts.
function takesSql(importer: Place, imported: Place): boolean {
	return /^effect\/sql(?:\/|$)/u.test(imported.importedAs) && !importer.importedAs.startsWith("effect/");
}

// Breadth first from the entries, so each chain printed is a shortest one. A Map hands out the keys added while it is walked. The walk
// ends at a server module: what that module imports is server code by right, and leaves the bundle with it.
export const serverCodeIn = Effect.fn("Build.serverCodeIn")(function* ({ entries, modules }: BundleGraph, root: string) {
	const placeOf = yield* placesUnder(root);
	const importers = new Map<string, string | undefined>(entries.map((entry) => [entry, undefined]));
	const found: string[] = [];
	const tell = Effect.fnUntraced(function* (chain: readonly string[], reason: string) {
		const shown = (yield* Effect.forEach(chain, placeOf)).map((place) => place.shown);
		found.push(
			`Server code reached the browser bundle: ${shown.at(-1)} is ${reason}. The import chain from the client entry:\n  ${shown.join("\n  → ")}`,
		);
	});
	for (const id of importers.keys()) {
		const module = modules.get(id);
		if (module === undefined) {
			continue;
		}
		const place = yield* placeOf(id);
		const imported = yield* Effect.forEach(module.imports, (each) => Effect.map(placeOf(each), (at) => ({ at, id: each })));
		const reason = reasonOf(
			module,
			place,
			imported.map(({ at }) => at.importedAs),
		);
		if (reason !== undefined) {
			yield* tell(chainTo(id, importers), reason);
			continue;
		}
		for (const each of imported) {
			if (takesSql(place, each.at)) {
				yield* tell([...chainTo(id, importers), each.id], "Effect's SQL client, effect/sql");
			} else if (!importers.has(each.id)) {
				importers.set(each.id, id);
			}
		}
	}
	return found.length === 0 ? Option.none<string>() : Option.some([...found, LAST_LINE].join("\n"));
});
