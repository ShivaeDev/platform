import type { BiomeConfig } from "#biome/configs.ts";
import type { Json } from "#compiler/readJson.ts";
import { scoped } from "#rules/suppressions/biome/declarations.ts";
import { itemsOf, member, textOf } from "#rules/suppressions/biome/json.ts";
import { settingsOf, TOOLS } from "#rules/suppressions/biome/settingsOf.ts";

export interface Weakening {
	readonly file: string;
	readonly includes: readonly string[];
	readonly line: number;
	readonly rule: string;
}

const SCOPED_SECTIONS: ReadonlyArray<readonly [string, string]> = [["files", "files"], ...TOOLS];

function includesOf(override: Json): readonly string[] {
	const includes = itemsOf(member(override, "includes")).flatMap((item) => textOf(item) ?? []);
	return includes.length === 0 ? ["**"] : includes;
}

function narrowsScope(globs: readonly string[]): boolean {
	return globs.length > 0 && (globs.some((glob) => glob.startsWith("!")) || !globs.includes("**"));
}

function narrowings(config: Json, base: string): readonly Omit<Weakening, "file">[] {
	return SCOPED_SECTIONS.flatMap(([key, name]) => {
		const list = member(member(config, key), "includes");
		const globs = itemsOf(list).flatMap((item) => textOf(item) ?? []);
		return list === undefined || !narrowsScope(globs)
			? []
			: [{ includes: globs.map((glob) => scoped(base, glob)), line: list.line, rule: `${name}/includes` }];
	});
}

export function weakeningsOf({ base, json, path }: BiomeConfig): readonly Weakening[] {
	const top = settingsOf(json).filter((setting) => setting.weak);
	return [
		...narrowings(json, base),
		...top.map(({ line, rule }) => ({ includes: [scoped(base, "**")], line, rule })),
		...itemsOf(member(json, "overrides")).flatMap((override) =>
			settingsOf(override)
				.filter((setting) => setting.weak)
				.map(({ line, rule }) => ({ includes: includesOf(override).map((glob) => scoped(base, glob)), line, rule })),
		),
	].map((weakening) => ({ ...weakening, file: path }));
}

export const IMPORT_LIST = "lint/style/noRestrictedImports";

export function ownImportLists({ json, path }: BiomeConfig): readonly { readonly file: string; readonly line: number }[] {
	return [json, ...itemsOf(member(json, "overrides"))]
		.flatMap(settingsOf)
		.filter(({ rule, weak }) => rule === IMPORT_LIST && !weak)
		.map(({ line }) => ({ file: path, line }));
}
