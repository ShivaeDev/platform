import type { Chain, Layer } from "#biome/configs.ts";
import type { Json } from "#compiler/readJson.ts";
import { scoped } from "#rules/suppressions/biome/declarations.ts";
import { itemsOf, member, textOf } from "#rules/suppressions/biome/json.ts";
import { type Setting, settingsOf, TOOLS } from "#rules/suppressions/biome/settingsOf.ts";

export interface Weakening {
	readonly includes: readonly string[];
	readonly layer: Layer;
	readonly line: number;
	readonly rule: string;
}

const SCOPED_SECTIONS: ReadonlyArray<readonly [string, string]> = [["files", "files"], ...TOOLS];

function replaces(later: Setting, earlier: Setting): boolean {
	return later.rule === earlier.rule || (later.wholeGroup && earlier.rule.startsWith(`${later.rule}/`));
}

function includesOf(override: Json): readonly string[] {
	const includes = itemsOf(member(override, "includes")).flatMap((item) => textOf(item) ?? []);
	return includes.length === 0 ? ["**"] : includes;
}

function narrowsScope(globs: readonly string[]): boolean {
	return globs.length > 0 && (globs.some((glob) => glob.startsWith("!")) || !globs.includes("**"));
}

function narrowings(config: Json, base: string): readonly Omit<Weakening, "layer">[] {
	return SCOPED_SECTIONS.flatMap(([key, name]) => {
		const list = member(member(config, key), "includes");
		const globs = itemsOf(list).flatMap((item) => textOf(item) ?? []);
		return list === undefined || !narrowsScope(globs)
			? []
			: [{ includes: globs.map((glob) => scoped(base, glob)), line: list.line, rule: `${name}/includes` }];
	});
}

function layerWeakenings(layer: Layer, later: readonly Layer[], base: string): readonly Weakening[] {
	const overriding = later.flatMap((next) => settingsOf(next.json));
	const top = settingsOf(layer.json).filter((setting) => setting.weak && !overriding.some((next) => replaces(next, setting)));
	return [
		...narrowings(layer.json, base),
		...top.map(({ line, rule }) => ({ includes: [scoped(base, "**")], line, rule })),
		...itemsOf(member(layer.json, "overrides")).flatMap((override) =>
			settingsOf(override)
				.filter((setting) => setting.weak)
				.map(({ line, rule }) => ({ includes: includesOf(override).map((glob) => scoped(base, glob)), line, rule })),
		),
	].map((weakening) => ({ ...weakening, layer }));
}

export const IMPORT_LIST = "lint/style/noRestrictedImports";

export function ownImportLists({ layers }: Chain): readonly { readonly file: string; readonly line: number }[] {
	return layers
		.filter(({ preset }) => preset === undefined)
		.flatMap(({ json, path }) =>
			[json, ...itemsOf(member(json, "overrides"))]
				.flatMap(settingsOf)
				.filter(({ rule, weak }) => rule === IMPORT_LIST && !weak)
				.map(({ line }) => ({ file: path, line })),
		);
}

export function weakeningsOf({ base, layers }: Chain): readonly Weakening[] {
	return layers.flatMap((layer, index) => layerWeakenings(layer, layers.slice(index + 1), base));
}
