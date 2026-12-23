import { posix } from "node:path";
import type { SourceFile as Tree } from "@typescript/native/ast";
import { Effect } from "effect";
import { Compiler } from "#compiler/service.ts";
import type { ImportGraph } from "#imports/graph.ts";
import { namedImports } from "#imports/named.ts";
import { isTestCode } from "#naming/testName.ts";
import type { SourceFile } from "#rule.ts";

const REGISTERED = /\/(?:[^/]*[Rr]egistration|[^/]*[Ss]creens?|[^/]*Shell|make|module|pages)\.[cm]?[jt]sx?$/u;

// A feature's own admin/ folder holds the modules its registration lists; client/admin/ and server/admin/ hold implementation.
const LISTED = /^(?!.*\/(?:client|server)\/).*\/admin\/[A-Z][^/]*\.ts$/u;

const COMPOSES = /\/(?:registration|modules?)\.[cm]?[jt]sx?$/u;

const BUILDERS = /^(?:adminApp|adminScreen)$/u;

const GUARDS = /^(?:permissionMiddleware|permissionReadPolicy|requirePermission)$/u;

function importsFrom(tree: Tree, scope: string, names: RegExp): boolean {
	return namedImports(tree).some(({ module, name }) => module.startsWith(scope) && names.test(name));
}

function sourceRoot(path: string): string | undefined {
	return /^(?:.*\/)?src\//u.exec(path)?.[0];
}

function inAdmin(path: string): boolean {
	return `/${path.slice(sourceRoot(path)?.length)}`.includes("/admin/");
}

function reachable(seeds: readonly string[], next: (file: string) => readonly string[]): ReadonlySet<string> {
	const reached = new Set(seeds);
	for (const file of reached) {
		for (const target of next(file)) {
			reached.add(target);
		}
	}
	return reached;
}

function memberFolder(path: string): string {
	const root = sourceRoot(path) ?? "";
	return posix.dirname(root + path.slice(root.length).replace("admin/", ""));
}

function adminFolder(path: string): string {
	const runtime = /^.*\/(?:client|server)(?=\/)/u.exec(path)?.[0] ?? posix.dirname(path);
	return posix.dirname(`${runtime}/admin${path.slice(runtime.length)}`);
}

export const adminFindings = Effect.fn("Imports.adminFindings")(function* (graph: ImportGraph, sources: readonly SourceFile[]) {
	const compiler = yield* Compiler;
	const files = sources.filter(({ path }) => sourceRoot(path) !== undefined && !isTestCode(path));
	const paths = files.map(({ path }) => path);
	const imports = new Map(paths.map((path): [string, string[]] => [path, []]));
	for (const { from, to } of graph.edges) {
		if (to.kind === "file" && sourceRoot(from) === sourceRoot(to.path)) {
			imports.get(from)?.push(to.path);
		}
	}
	function next(path: string): readonly string[] {
		return imports.get(path) ?? [];
	}
	const trees = yield* compiler.sourceTrees(files.filter(({ path }) => !inAdmin(path)));
	// A file that asks for a permission of an admin/ folder serves administrators only.
	const serving = [...trees].filter(
		([{ path }, tree]) => importsFrom(tree, "@shivaedev/admin/", BUILDERS) || (importsFrom(tree, "@shivaedev/", GUARDS) && next(path).some(inAdmin)),
	);
	const seeds = new Set([...paths.filter(inAdmin), ...serving.map(([{ path }]) => path)]);
	const admin = reachable([...seeds], next);
	const member = reachable(
		paths.filter((path) => !seeds.has(path) && (!admin.has(path) || COMPOSES.test(path))),
		(path) => next(path).filter((target) => !(seeds.has(target) && COMPOSES.test(path) && (REGISTERED.test(target) || LISTED.test(target)))),
	);
	return paths.flatMap((path) => {
		if (inAdmin(path)) {
			return member.has(path) ? [{ file: path, message: `Member code reaches this admin/ file. Move it to ${memberFolder(path)}/.` }] : [];
		}
		return member.has(path)
			? []
			: [{ file: path, message: `Only admin permissions or registrations reach this file. Move it to ${adminFolder(path)}/.` }];
	});
});
