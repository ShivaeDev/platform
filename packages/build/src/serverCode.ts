import { Effect, Option, Path } from "effect";
import { type Owner, ownerOf } from "#ownerOf.ts";
import { type ReachedServerCode, serverCodeFailure } from "#serverCodeFailure.ts";

export interface BundleModule {
	readonly builtin: boolean;
	readonly fromOperation: readonly string[];
	readonly imports: readonly string[];
}

export interface BundleGraph {
	readonly entries: readonly string[];
	readonly modules: ReadonlyMap<string, BundleModule>;
}

export interface ServerMarkers {
	readonly defineModule: ReadonlySet<string>;
	readonly sql: ReadonlySet<string>;
}

function definesOperations(module: BundleModule): boolean {
	return module.fromOperation.includes("query") || module.fromOperation.includes("command");
}

const reasonOf = Effect.fn("Build.reasonOf")(function* (
	id: string,
	module: BundleModule,
	markers: ServerMarkers,
	owners: Map<string, Option.Option<Owner>>,
) {
	const path = yield* Path.Path;
	if (module.builtin) {
		return Option.some("a Node builtin");
	}
	if (module.imports.some((imported) => markers.defineModule.has(imported))) {
		return Option.some("a module file: it calls defineModule");
	}
	if (definesOperations(module)) {
		return Option.some("an operation file: it defines a query or a command");
	}
	const owner = yield* ownerOf(id, owners);
	const folders = Option.match(owner, { onNone: () => "", onSome: ({ directory }) => path.dirname(path.relative(directory, id)) });
	if (folders.split(path.sep).includes("server")) {
		return Option.some("under a server/ folder");
	}
	return Option.none<string>();
});

// Effect's own index re-exports modules that import effect/sql, which tree shaking drops, so the import edge decides: every
// importer of effect/sql outside Effect counts, however many paths inside Effect reach the same module sooner.
const importsSqlFromOutside = Effect.fn("Build.importsSqlFromOutside")(function* (
	importer: string,
	imported: string,
	markers: ServerMarkers,
	owners: Map<string, Option.Option<Owner>>,
) {
	const path = yield* Path.Path;
	if (![...markers.sql].some((directory) => imported.startsWith(`${directory}${path.sep}`))) {
		return false;
	}
	const sqlOwner = yield* ownerOf(imported, owners);
	const importerOwner = yield* ownerOf(importer, owners);
	return !Option.exists(importerOwner, (each) => Option.exists(sqlOwner, ({ directory }) => each.directory === directory));
});

function chainTo(id: string, parents: ReadonlyMap<string, string | undefined>): readonly string[] {
	const chain: string[] = [];
	for (let each: string | undefined = id; each !== undefined; each = parents.get(each)) {
		chain.unshift(each);
	}
	return chain;
}

interface Walk {
	readonly found: ReachedServerCode[];
	readonly owners: Map<string, Option.Option<Owner>>;
	readonly parents: Map<string, string | undefined>;
	readonly pending: string[];
}

const visit = Effect.fn("Build.visit")(function* (id: string, module: BundleModule, walk: Walk, markers: ServerMarkers) {
	const reason = yield* reasonOf(id, module, markers, walk.owners);
	if (Option.isSome(reason)) {
		walk.found.push({ chain: chainTo(id, walk.parents), reason: reason.value });
		return;
	}
	for (const imported of module.imports) {
		if (yield* importsSqlFromOutside(id, imported, markers, walk.owners)) {
			walk.found.push({ chain: [...chainTo(id, walk.parents), imported], reason: "Effect's SQL client, effect/sql" });
		} else if (!walk.parents.has(imported)) {
			walk.parents.set(imported, id);
			walk.pending.push(imported);
		}
	}
});

// Breadth first from the entries, so each chain printed is a shortest one. The walk ends at a server module: what that module
// imports is server code by right, and leaves the bundle with it.
export const serverCodeIn = Effect.fn("Build.serverCodeIn")(function* (graph: BundleGraph, markers: ServerMarkers, root: string) {
	const walk: Walk = {
		found: [],
		owners: new Map(),
		parents: new Map(graph.entries.map((entry) => [entry, undefined])),
		pending: [...graph.entries],
	};
	for (let id = walk.pending.shift(); id !== undefined; id = walk.pending.shift()) {
		const module = graph.modules.get(id);
		if (module !== undefined) {
			yield* visit(id, module, walk, markers);
		}
	}
	return walk.found.length === 0 ? Option.none<string>() : Option.some(yield* serverCodeFailure(walk.found, root, walk.owners));
});
