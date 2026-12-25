import { posix } from "node:path";
import { Effect } from "effect";
import { PRESET, rootConfigText } from "#biome/rootConfigText.ts";
import type { Json } from "#compiler/readJson.ts";
import { Compiler } from "#compiler/service.ts";
import type { Finding, RuleInputs } from "#rule.ts";
import { itemsOf, member, textOf } from "#rules/suppressions/biome/json.ts";

export interface BiomeConfig {
	readonly base: string;
	readonly json: Json;
	readonly path: string;
}

const CONFIG = /(?:^|\/)biome\.jsonc?$/u;

// Biome reads "//" in a nested config as the root config.
const ROOT = "//";

function presetFindings({ base, json, path }: BiomeConfig): readonly Finding[] {
	const extended = member(json, "extends");
	const entries = itemsOf(extended).map(textOf);
	return (entries.length === 1 && entries[0] === PRESET) || (base !== "" && textOf(extended) === ROOT)
		? []
		: [
				{
					file: path,
					line: extended?.line,
					message: `Extend "${PRESET}" and nothing else${base === "" ? "" : `, or "${ROOT}" for the root config`}. Without it Biome drops the shared checks for the files under this config, and another preset can turn them off unseen.`,
					subject: "preset",
				},
			];
}

export const biomeConfigs = Effect.fn("Biome.biomeConfigs")(function* ({ files, readText }: RuleInputs) {
	const compiler = yield* Compiler;
	const { path: root } = yield* rootConfigText(readText);
	const read = yield* Effect.forEach(
		new Set([root, ...files.filter((path) => CONFIG.test(path))]),
		Effect.fnUntraced(function* (path) {
			const parsed = yield* compiler.readJson((yield* readText(path)) ?? "{}");
			if (parsed._tag === "Unreadable") {
				return { configs: [], problems: [{ file: path, message: `Cannot read this Biome config: ${parsed.reason}.` }] };
			}
			const directory = posix.dirname(path);
			const config: BiomeConfig = { base: directory === "." ? "" : directory, json: parsed.json, path };
			return { configs: [config], problems: presetFindings(config) };
		}),
		{ concurrency: "unbounded" },
	);
	return { configs: read.flatMap(({ configs }) => configs), problems: read.flatMap(({ problems }) => problems) };
});
