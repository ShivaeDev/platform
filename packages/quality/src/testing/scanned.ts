import { join } from "node:path";
import { Effect, FileSystem } from "effect";
import { configureRegistered } from "#adapters/rule.ts";
import { services } from "#adapters/runMain.ts";
import { collectInventory } from "#inventory/collect.ts";
import { readOptionalText } from "#inventory/filesystem.ts";
import { setManifestFiles } from "#manifestInventory.ts";
import type { Findings, Rule, RuleInputs } from "#rule.ts";
import { typeScriptProgram } from "#typeScriptProgram.ts";

const EXTENSIONS = [".ts", ".tsx", ".mts", ".cts", ".js", ".jsx", ".mjs", ".cjs"];

export const scanned = Effect.fn("QualityTesting.scanned")(function* (root: string) {
	const inventory = yield* collectInventory(root, { exclude: [], extensions: EXTENSIONS, sources: ["."] }).pipe(Effect.orDie);
	const fs = yield* FileSystem.FileSystem;
	const readText: RuleInputs["readText"] = (path) => readOptionalText(join(root, path)).pipe(Effect.provideService(FileSystem.FileSystem, fs));
	setManifestFiles(readText, inventory.manifestFiles);
	const typeScript = yield* typeScriptProgram(root, inventory.sources).pipe(Effect.orDie);
	return { files: inventory.files, readText, root, sources: inventory.sources, typeScript } satisfies RuleInputs;
}, Effect.provide(services));

export function findingsIn<TInput>(rule: Rule<string, TInput>, options: TInput | undefined, root: string): Effect.Effect<Findings, unknown> {
	return Effect.gen(function* () {
		const configured = yield* Effect.orDie(configureRegistered(rule, options));
		if (configured._tag === "Invalid") {
			return yield* Effect.die(new Error(`invalid options: ${configured.issues.join("; ")}`));
		}
		return yield* configured.check(yield* scanned(root));
	}).pipe(Effect.scoped, Effect.provide(services));
}
