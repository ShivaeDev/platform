import { Effect } from "effect";

export const PRESET = "@shivaedev/quality/biome/preset.json";

export const rootConfigText = Effect.fn("Biome.rootConfigText")(function* <TError, TRequirements>(
	readText: (path: string) => Effect.Effect<string | undefined, TError, TRequirements>,
) {
	const text = yield* readText("biome.json");
	const other = text === undefined ? yield* readText("biome.jsonc") : undefined;
	return other === undefined ? { path: "biome.json", text } : { path: "biome.jsonc", text: other };
});
