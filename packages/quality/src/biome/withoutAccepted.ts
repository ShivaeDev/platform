import { resolve } from "node:path";
import { isImportDeclaration, isNamedImports, isStringLiteral, type SourceFile } from "@typescript/native/ast";
import { Effect, FileSystem } from "effect";
import type { Diagnostic } from "#biome/report.ts";
import { toolContractDefaults } from "#biome/toolContractDefaults.ts";
import { Compiler } from "#compiler/service.ts";

const SHADOWED = "lint/suspicious/noShadowRestrictedNames";

// Effect names these root modules after the globals they extend, and its own docs import them unaliased.
const EFFECT_GLOBALS: ReadonlySet<string> = new Set(["Array", "BigInt", "Boolean", "Function", "Number", "RegExp", "String", "Symbol"]);

interface Place {
	readonly column?: number;
	readonly line: number;
}

function placed(path: string, { column = 0, line }: Place): string {
	return `${path}:${String(line)}:${String(column)}`;
}

function effectGlobals(path: string, tree: SourceFile): readonly string[] {
	return tree.statements
		.filter(isImportDeclaration)
		.filter(({ moduleSpecifier }) => isStringLiteral(moduleSpecifier) && moduleSpecifier.text === "effect")
		.flatMap(({ importClause }) => {
			const bindings = importClause?.namedBindings;
			return bindings !== undefined && isNamedImports(bindings) ? [...bindings.elements] : [];
		})
		.filter(({ name, propertyName }) => EFFECT_GLOBALS.has(name.text) && (propertyName ?? name).text === name.text)
		.map(({ name }) => {
			const { character, line } = tree.getLineAndCharacterOfPosition(name.getStart(tree));
			return placed(path, { column: character + 1, line: line + 1 });
		});
}

const importedGlobals = Effect.fn("Biome.importedGlobals")(function* (root: string, diagnostics: readonly Diagnostic[]) {
	const files = yield* FileSystem.FileSystem;
	const { sourceTrees } = yield* Compiler;
	const shadowed = diagnostics.flatMap(({ category, location }) => (category === SHADOWED && location.path !== undefined ? [location.path] : []));
	const sources = yield* Effect.forEach(new Set(shadowed), (path) =>
		Effect.map(files.readFileString(resolve(root, path)), (text) => ({ path, text })),
	);
	const trees = yield* sourceTrees(sources);
	return new Set([...trees].flatMap(([{ path }, tree]) => effectGlobals(path, tree)));
});

export const withoutAccepted = Effect.fn("Biome.withoutAccepted")(function* (root: string, diagnostics: readonly Diagnostic[]) {
	const toolDefaults = yield* toolContractDefaults(root, diagnostics);
	const globals = yield* importedGlobals(root, diagnostics);
	return diagnostics.filter(({ category, location: { path, start } }) => {
		if (path === undefined) {
			return true;
		}
		if (category === "lint/style/noDefaultExport") {
			return !toolDefaults.has(resolve(root, path));
		}
		return !(category === SHADOWED && start !== undefined && globals.has(placed(path, start)));
	});
});
