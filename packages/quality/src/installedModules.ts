import { relative } from "node:path";
import { Effect, FileSystem } from "effect";
import type { ModuleLink } from "#compiler/linkedProgram.ts";
import type { ModuleRequest } from "#compiler/resolveModules.ts";
import { Compiler } from "#compiler/service.ts";
import type { ImportEdge } from "#imports/graph.ts";
import { importSites } from "#imports/sites.ts";
import { posix } from "#inventory/ignoreScope.ts";
import { linesOf } from "#inventory/linesOf.ts";
import type { RuleInputs, SourceFile } from "#rule.ts";

const FOLLOWED = /^(?:[.#]|@shivaedev\/)/u;

// The installed Platform modules the sources reach, because a kit may come from one, and the links that lead to them.
// A module outside the sources goes by its absolute path: a linked package lies outside the root, where no relative path names it.
export const installedModules = Effect.fn("Stories.installedModules")(function* (inputs: RuleInputs, edges: readonly ImportEdge[]) {
	const compiler = yield* Compiler;
	const fileSystem = yield* FileSystem.FileSystem;
	const root = yield* fileSystem.realPath(inputs.root);
	const known = new Set(inputs.sources.map((file) => file.path));
	const files: SourceFile[] = [];
	const links: ModuleLink[] = [];
	function nameOf(path: string): string {
		const inRoot = posix(relative(root, path));
		return known.has(inRoot) ? inRoot : posix(path).slice(1);
	}
	let from = root;
	let requests: readonly ModuleRequest[] = edges.filter(({ specifier, to }) => to.kind === "external" && specifier.startsWith("@shivaedev/"));
	while (requests.length > 0) {
		const paths = yield* compiler.resolveModules(from, requests);
		const found = requests.flatMap((request, index): readonly ModuleLink[] => {
			const path = paths[index];
			return path === undefined ? [] : [{ from: request.from, specifier: request.specifier, to: nameOf(path) }];
		});
		const added = new Set(found.map(({ to }) => to)).difference(known);
		const read = yield* Effect.forEach(added, (path) =>
			Effect.map(fileSystem.readFileString(`/${path}`), (text): SourceFile => ({ lines: linesOf(text), path, text })),
		);
		for (const path of added) {
			known.add(path);
		}
		files.push(...read);
		links.push(...found);
		from = "/";
		requests = [...(yield* compiler.sourceTrees(read))].flatMap(([{ path }, tree]) =>
			importSites(tree).flatMap(({ specifier }) => (FOLLOWED.test(specifier) ? [{ from: path, specifier }] : [])),
		);
	}
	return { files, links };
});
