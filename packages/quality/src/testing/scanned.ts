import { join } from "node:path";
import { Effect, FileSystem } from "effect";
import { collectInventory } from "#inventory/collect.ts";
import { readOptionalText } from "#inventory/filesystem.ts";
import { setManifestFiles } from "#manifestInventory.ts";
import type { RuleInputs } from "#rule.ts";
import { services } from "#services.ts";

const EXTENSIONS = [".ts", ".tsx", ".mts", ".cts", ".js", ".jsx", ".mjs", ".cjs"];

export const scanned = Effect.fn("QualityTesting.scanned")(function* (root: string) {
	const inventory = yield* collectInventory(root, { extensions: EXTENSIONS, sources: ["."] }).pipe(Effect.orDie);
	const fs = yield* FileSystem.FileSystem;
	const readText: RuleInputs["readText"] = (path) => readOptionalText(join(root, path)).pipe(Effect.provideService(FileSystem.FileSystem, fs));
	setManifestFiles(readText, inventory.manifestFiles);
	return { files: inventory.files, readText, root, sources: inventory.sources } satisfies RuleInputs;
}, Effect.provide(services));
