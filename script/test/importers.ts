import { posix } from "node:path";
import { Effect, FileSystem, Option } from "effect";
import { Compiler } from "@shivaedev/quality/compiler/service.ts";
import type { Endpoint } from "@shivaedev/quality/imports/Endpoint.ts";
import { importSites } from "@shivaedev/quality/imports/sites.ts";
import { importTargets } from "@shivaedev/quality/imports/targets.ts";

const MODULE = /\.tsx?$/u;

// A path that a module builds from its own place, such as the entry of a process that a test starts.
const BESIDE = /(?:\bnew URL|\bimport\.meta\.resolve)\(\s*(?<quote>["'`])(?<path>\.[^"'`$]*)\k<quote>/gu;

interface Reference {
	readonly from: string;
	readonly specifier: string;
	readonly to: Endpoint | undefined;
}

const references = Effect.fn("RelatedTests.references")(function* (root: string, paths: readonly string[]) {
	const compiler = yield* Compiler;
	const files = yield* FileSystem.FileSystem;
	// Git also lists a file that was deleted without a commit.
	const texts = yield* Effect.forEach(paths, (path) => Effect.option(files.readFileString(`${root}${path}`)), { concurrency: 32 });
	const trees = yield* compiler.sourceTrees(
		texts.flatMap((text, index) => (Option.isSome(text) ? [{ path: paths[index] ?? "", text: text.value }] : [])),
	);
	const imports = [...trees].flatMap(([{ path }, tree]) =>
		importSites(tree)
			.filter(({ type }) => !type)
			.map(({ specifier }) => ({ from: path, specifier })),
	);
	const targets = yield* importTargets(root, imports);
	return [
		...imports.map((site, index): Reference => ({ ...site, to: targets[index] })),
		...[...trees.keys()].flatMap(({ path, text }) =>
			[...text.matchAll(BESIDE)].map(({ groups }): Reference => {
				const specifier = groups?.path ?? "";
				return { from: path, specifier, to: { kind: "file", path: posix.join(posix.dirname(path), specifier) } };
			}),
		),
	];
});

// Leads from each file of the repository to the modules that import it, generated modules that Git ignores included.
export const importers = Effect.fn("RelatedTests.importers")(function* (root: string, modules: readonly string[]) {
	const found = new Map<string, string[]>();
	const unresolved: Reference[] = [];
	const read = new Set<string>();
	for (let next = modules; next.length > 0; ) {
		const reached = yield* references(root, next);
		for (const path of next) {
			read.add(path);
		}
		for (const reference of reached) {
			const { from, to } = reference;
			if (to?.kind === "file") {
				found.set(to.path, [...(found.get(to.path) ?? []), from]);
			} else if (to === undefined || to.package.startsWith("@shivaedev/")) {
				unresolved.push(reference);
			}
		}
		next = [...new Set(reached.flatMap(({ to }) => (to?.kind === "file" && MODULE.test(to.path) && !read.has(to.path) ? [to.path] : [])))];
	}
	return { found, unresolved };
});
