import { posix } from "node:path";
import { isStringLiteralLikeNode, type SourceFile } from "@typescript/native/ast";
import { Effect } from "effect";
import { Compiler } from "@shivaedev/quality/compiler/service.ts";
import { targets } from "#package-check/model.ts";

type ImportMap = Readonly<Record<string, unknown>>;

export const CODE = /\.(?:d\.ts|js|ts|tsx)$/u;

function patternMatch(key: string, specifier: string): string | undefined {
	const [prefix = "", suffix, ...rest] = key.split("*");
	if (suffix === undefined || rest.length > 0 || specifier.length < key.length - 1) {
		return undefined;
	}
	return specifier.startsWith(prefix) && specifier.endsWith(suffix) ? specifier.slice(prefix.length, specifier.length - suffix.length) : undefined;
}

function substitute(value: unknown, star: string): unknown {
	if (typeof value === "string") {
		return value.replaceAll("*", star);
	}
	if (typeof value !== "object" || value === null) {
		return value;
	}
	return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, substitute(entry, star)]));
}

// Node picks the exact key, then the pattern with the longest prefix before its "*".
export function importKey(imports: ImportMap, specifier: string): string | undefined {
	if (specifier in imports && !specifier.includes("*")) {
		return specifier;
	}
	const [best] = Object.keys(imports)
		.flatMap((key) => {
			const star = patternMatch(key, specifier);
			return star === undefined ? [] : [{ key, star }];
		})
		.sort((left, right) => right.key.indexOf("*") - left.key.indexOf("*") || right.key.length - left.key.length);
	return best?.key;
}

export function importEntry(imports: ImportMap, specifier: string): unknown {
	const key = importKey(imports, specifier);
	if (key === undefined) {
		return undefined;
	}
	const star = patternMatch(key, specifier);
	return star === undefined ? imports[key] : substitute(imports[key], star);
}

function aliasProblems(imports: ImportMap, packed: ReadonlySet<string>, path: string, specifier: string): string[] {
	const entry = importEntry(imports, specifier);
	if (entry === undefined) {
		return [`${path} imports ${specifier}, which no imports entry declares`];
	}
	return targets(entry)
		.filter((target) => !packed.has(posix.normalize(target)))
		.map((target) => `${path} imports ${specifier}, whose target ${target} is not packed`);
}

export function importedModules(tree: SourceFile): string[] {
	return [...tree.imports, ...tree.moduleAugmentations].filter(isStringLiteralLikeNode).map(({ text }) => text);
}

// Every packed module's "#" import must name an imports entry whose every target, for any condition a consumer may set, is packed.
export const missingImportTargets = Effect.fn("Packed.missingImportTargets")(function* (
	imports: ImportMap,
	packed: ReadonlySet<string>,
	sources: ReadonlyMap<string, string>,
) {
	const compiler = yield* Compiler;
	const trees = yield* compiler.sourceTrees([...sources].map(([path, text]) => ({ lines: [], path, text })));
	return [...trees].flatMap(([{ path }, tree]) =>
		importedModules(tree)
			.filter((name) => name.startsWith("#"))
			.flatMap((name) => aliasProblems(imports, packed, path, name)),
	);
});
