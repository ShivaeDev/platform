import { Effect, Path } from "effect";
import { loadConfig, type ResolvedConfig } from "#config/load.ts";
import { type BaselineFile, readBaseline } from "#engine/baselineFile.ts";
import { generateFirst } from "#engine/generateFirst.ts";
import { installedDependencies } from "#engine/installedDependencies.ts";
import { ofNamedRules, withNamedRules } from "#engine/namedRules.ts";
import { runRules } from "#engine/runRules.ts";
import type { Violation } from "#engine/violation.ts";
import { biomeExceptions } from "#exceptions/biomeFindings.ts";
import type { RegistryEntry, StaleRegistryEntry } from "#exceptions/registry.ts";
import { registryEntries } from "#exceptions/registryEntries.ts";
import { SetupFailure } from "#failure.ts";
import { collectInventory, type Inventory } from "#inventory/collect.ts";
import { setManifestFiles } from "#manifestInventory.ts";
import { manifestReader } from "#manifestReader.ts";
import type { RuleServices } from "#rule.ts";

export interface Session {
	readonly baseline: BaselineFile;
	readonly config: ResolvedConfig;
	readonly inventory: Inventory;
	readonly registry: readonly RegistryEntry[];
	readonly staleRegistry: readonly StaleRegistryEntry[];
	readonly violations: readonly Violation[];
}

function setup<TValue, TRequirements>(effect: Effect.Effect<TValue, Error, TRequirements>): Effect.Effect<TValue, SetupFailure, TRequirements> {
	return Effect.mapError(effect, (failure) =>
		failure instanceof SetupFailure ? failure : new SetupFailure({ cause: failure, message: failure.message }),
	);
}

export const scan = Effect.fn("Engine.scan")(function* (
	config: ResolvedConfig,
): Effect.fn.Return<Pick<Session, "inventory" | "staleRegistry" | "violations">, SetupFailure, RuleServices> {
	const { relative } = yield* Path.Path;

	const inventory = yield* setup(collectInventory(config.root, config));
	const readText = yield* manifestReader(config.root);
	setManifestFiles(readText, inventory.manifestFiles);
	const inputs = {
		configFile: relative(config.root, config.file),
		entries: config.entries,
		exceptions: config.exceptions,
		files: inventory.files,
		nonEffectFolders: config.nonEffectFolders,
		readText,
		root: config.root,
		sources: inventory.sources,
	};
	const { kept, stale } = yield* setup(biomeExceptions(yield* runRules(config.active, inputs, config.skippedHalves), inputs, config.skippedHalves));
	return { inventory, staleRegistry: stale, violations: kept };
});

export type RunSet = "fast" | "full";

// A fast run leaves deep rules and deep halves out and sets aside the baseline entries and exceptions it cannot judge.
function selected(config: ResolvedConfig, set: RunSet): ResolvedConfig {
	if (set === "full") {
		return config;
	}
	const active = config.active.filter((rule) => rule.depth === "fast");
	return {
		...config,
		active,
		skipped: new Set(config.active.filter((rule) => rule.depth === "deep").map((rule) => rule.id)),
		skippedHalves: new Set(active.filter((rule) => rule.deepHalf !== undefined).map((rule) => rule.id)),
	};
}

export const openSession = Effect.fn("Engine.openSession")(function* (
	cwd: string,
	configPath: string | undefined,
	set: RunSet = "full",
	rules: readonly string[] = [],
): Effect.fn.Return<Session, SetupFailure, RuleServices> {
	const loaded = yield* loadConfig(cwd, configPath);
	const config = selected(rules.length === 0 ? loaded : yield* withNamedRules(loaded, rules), set);
	yield* installedDependencies(config.root);
	const baseline = yield* readBaseline(config);
	yield* generateFirst(config.root);
	const scanned = yield* scan(config);
	const session = { ...scanned, baseline, config, registry: registryEntries(config.exceptions) };
	return rules.length === 0 ? session : ofNamedRules(session, rules);
});
