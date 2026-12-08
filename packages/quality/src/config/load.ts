import { Effect, type FileSystem, Path } from "effect";
import { readConfig } from "#adapters/readConfig.ts";
import { type ConfigInput, decodeConfig } from "#config/decode.ts";
import { DEFAULT_EXTENSIONS } from "#config/defaultExtensions.ts";
import { type ResolvedRules, resolveRules } from "#config/resolve.ts";
import type { PreCommit } from "#config.ts";
import { validOrFail } from "#decoded.ts";
import type { ExceptionDeclaration } from "#exceptions/declaration.ts";
import type { SetupFailure } from "#failure.ts";
import type { InventoryScope } from "#inventory/collect.ts";

export interface ResolvedConfig extends ResolvedRules, InventoryScope {
	readonly baseline: string;
	readonly entries: readonly string[];
	readonly exceptions: readonly ExceptionDeclaration[];
	readonly file: string;
	readonly nonEffectFolders: readonly string[];
	readonly preCommit: PreCommit;
	readonly root: string;
}

function resolved(root: string, file: string, config: ConfigInput, rules: ResolvedRules): ResolvedConfig {
	return {
		...rules,
		baseline: config.baseline ?? "quality-baseline.jsonl",
		entries: config.entries ?? [],
		exceptions: config.exceptions ?? [],
		exclude: [],
		extensions: config.extensions ?? DEFAULT_EXTENSIONS,
		file,
		nonEffectFolders: config.nonEffectFolders ?? [],
		preCommit: config.preCommit ?? "full",
		root,
		sources: config.sources ?? ["."],
	};
}

export const loadConfig = Effect.fn("Config.loadConfig")(function* (
	cwd: string,
	path: string | undefined,
): Effect.fn.Return<ResolvedConfig, SetupFailure, FileSystem.FileSystem | Path.Path> {
	const { dirname } = yield* Path.Path;

	const { file, loaded } = yield* readConfig(cwd, path);
	const config = yield* validOrFail(file, decodeConfig(loaded));
	const rules = yield* validOrFail(file, yield* resolveRules(config));
	return resolved(dirname(file), file, config, rules);
});
