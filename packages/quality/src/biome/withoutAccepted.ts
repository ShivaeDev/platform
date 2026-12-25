import { resolve } from "node:path";
import { Effect, FileSystem } from "effect";
import { isImportDeclaration, isNamedImports, isStringLiteral, type SourceFile } from "typescript/ast";
import { harmlessPlaces } from "#biome/harmlessPlaces.ts";
import type { Diagnostic } from "#biome/report.ts";
import { toolContractDefaults } from "#biome/toolContractDefaults.ts";
import { Compiler } from "#compiler/service.ts";

// Effect names these root modules after the globals they extend, and its own docs import them unaliased.
const EFFECT_GLOBALS: ReadonlySet<string> = new Set(["Array", "BigInt", "Boolean", "Function", "Number", "RegExp", "String", "Symbol"]);

interface Place {
	readonly column?: number;
	readonly line: number;
}

function placed(category: string, path: string, { column = 0, line }: Place): string {
	return `${category} ${path}:${String(line)}:${String(column)}`;
}

function effectGlobals(tree: SourceFile): readonly number[] {
	return tree.statements
		.filter(isImportDeclaration)
		.filter(({ moduleSpecifier }) => isStringLiteral(moduleSpecifier) && moduleSpecifier.text === "effect")
		.flatMap(({ importClause }) => {
			const bindings = importClause?.namedBindings;
			return bindings !== undefined && isNamedImports(bindings) ? [...bindings.elements] : [];
		})
		.filter(({ name, propertyName }) => EFFECT_GLOBALS.has(name.text) && (propertyName ?? name).text === name.text)
		.map(({ name }) => name.getStart(tree));
}

const ACCEPTED: typeof harmlessPlaces = { ...harmlessPlaces, "lint/suspicious/noShadowRestrictedNames": effectGlobals };

const acceptedPlaces = Effect.fn("Biome.acceptedPlaces")(function* (root: string, diagnostics: readonly Diagnostic[]) {
	const files = yield* FileSystem.FileSystem;
	const { sourceTrees } = yield* Compiler;
	const paths = diagnostics.flatMap(({ category = "", location }) => (category in ACCEPTED && location.path !== undefined ? [location.path] : []));
	const sources = yield* Effect.forEach(new Set(paths), (path) => Effect.map(files.readFileString(resolve(root, path)), (text) => ({ path, text })));
	return new Set(
		[...(yield* sourceTrees(sources))].flatMap(([{ path }, tree]) =>
			Object.entries(ACCEPTED).flatMap(([category, accepted]) =>
				accepted(tree).map((position) => {
					const { character, line } = tree.getLineAndCharacterOfPosition(position);
					return placed(category, path, { column: character + 1, line: line + 1 });
				}),
			),
		),
	);
});

export const withoutAccepted = Effect.fn("Biome.withoutAccepted")(function* (root: string, diagnostics: readonly Diagnostic[]) {
	const toolDefaults = yield* toolContractDefaults(root, diagnostics);
	const accepted = yield* acceptedPlaces(root, diagnostics);
	return diagnostics.filter(({ category = "", location: { path, start } }) => {
		if (path === undefined) {
			return true;
		}
		if (category === "lint/style/noDefaultExport") {
			return !toolDefaults.has(resolve(root, path));
		}
		return start === undefined || !accepted.has(placed(category, path, start));
	});
});
