import { Effect } from "effect";
import { Compiler } from "#compiler/service.ts";
import type { RuleInputs } from "#rule.ts";
import { itemsOf, member, textOf } from "#rules/suppressions/biome/json.ts";

export const PRESET = "@shivaedev/quality/biome/preset.json";

export const rootConfigText = Effect.fn("Biome.rootConfigText")(function* <TError, TRequirements>(
	readText: (path: string) => Effect.Effect<string | undefined, TError, TRequirements>,
) {
	const text = yield* readText("biome.json");
	const other = text === undefined ? yield* readText("biome.jsonc") : undefined;
	return other === undefined ? { path: "biome.json", text } : { path: "biome.jsonc", text: other };
});

export const rootConfig = Effect.fn("Biome.rootConfig")(function* (readText: RuleInputs["readText"]) {
	const compiler = yield* Compiler;
	const { path, text } = yield* rootConfigText(readText);
	const parsed = text === undefined ? undefined : yield* compiler.readJson(text);
	const extended = parsed?._tag === "Parsed" ? itemsOf(member(parsed.json, "extends")).map(textOf) : [];
	return { extendsPreset: extended.includes(PRESET), path };
});
