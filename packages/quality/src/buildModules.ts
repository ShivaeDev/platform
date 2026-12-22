import {
	isIdentifier,
	isImportDeclaration,
	isPropertyAccessExpression,
	isStringLiteral,
	type Node,
	type SourceFile as Tree,
} from "@typescript/native/ast";
import type { ImportGraph } from "#imports/graph.ts";

const BUNDLERS = /\b(?:esbuild|rolldown|Bun)\b/u;

export interface BuildModules {
	// The modules that use a bundler, and those that import one of them.
	readonly building: ReadonlyMap<string, Tree>;
	readonly imported: (from: Node, specifier: string) => string | undefined;
	readonly importsOf: (path: string) => readonly string[];
	readonly trees: ReadonlyMap<string, Tree>;
}

function usesBundler(node: Node): boolean {
	return (
		(isImportDeclaration(node) && isStringLiteral(node.moduleSpecifier) && ["esbuild", "rolldown"].includes(node.moduleSpecifier.text))
		|| (isPropertyAccessExpression(node) && isIdentifier(node.expression) && node.expression.text === "Bun" && node.name.text === "build")
		|| node.forEachChild(usesBundler) === true
	);
}

export function buildModules(trees: ReadonlyMap<string, Tree>, graph: ImportGraph): BuildModules {
	const imports = new Map<string, Map<string, string>>();
	const importers = new Map<string, Set<string>>();
	for (const { from, specifier, to, type } of graph.edges) {
		if (type || to.kind !== "file") {
			continue;
		}
		imports.set(from, (imports.get(from) ?? new Map<string, string>()).set(specifier, to.path));
		importers.set(to.path, (importers.get(to.path) ?? new Set<string>()).add(from));
	}
	const building = new Map([...trees].filter(([, tree]) => BUNDLERS.test(tree.text) && usesBundler(tree)));
	// A Map visits what is added while it is read, so the importers of importers follow.
	for (const [path] of building) {
		for (const importer of importers.get(path) ?? []) {
			const tree = trees.get(importer);
			if (tree !== undefined && !building.has(importer)) {
				building.set(importer, tree);
			}
		}
	}
	return {
		building,
		imported: (from, specifier) => imports.get(from.getSourceFile().fileName.slice(1))?.get(specifier),
		importsOf: (path) => [...(imports.get(path)?.values() ?? [])],
		trees,
	};
}
