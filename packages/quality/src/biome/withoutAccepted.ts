import { resolve } from "node:path";
import { Effect, FileSystem } from "effect";
import type { SourceFile } from "typescript/ast";
import { harmlessPlaces } from "#biome/harmlessPlaces.ts";
import type { Diagnostic } from "#biome/report.ts";
import { Compiler } from "#compiler/service.ts";
import { globalNamedImports, isRenamed } from "#imports/effectNames.ts";

interface Place {
	readonly column?: number;
	readonly line: number;
}

function placed(category: string, path: string, { column = 0, line }: Place): string {
	return `${category} ${path}:${String(line)}:${String(column)}`;
}

// Effect's own docs import the modules it names after globals unaliased.
function effectGlobals(tree: SourceFile): readonly number[] {
	return globalNamedImports(tree)
		.filter((specifier) => !isRenamed(specifier))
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
	const accepted = yield* acceptedPlaces(root, diagnostics);
	return diagnostics.filter(
		({ category = "", location: { path, start } }) => path === undefined || start === undefined || !accepted.has(placed(category, path, start)),
	);
});
