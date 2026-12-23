import { join } from "node:path";
import { Effect, type FileSystem, type Path } from "effect";
import { type BaselineEntry, decodeBaseline } from "#baseline/format.ts";
import { type Shard, shardOf, shardPaths } from "#baseline/shards.ts";
import type { ResolvedConfig } from "#config/load.ts";
import { validOrFail } from "#decoded.ts";
import { SetupFailure, setupFailure } from "#failure.ts";
import { readOptionalText } from "#inventory/filesystem.ts";

export interface BaselineFile {
	readonly entries: readonly BaselineEntry[];
	readonly files: ReadonlyMap<string, Shard>;
}

export function readInput(root: string, path: string): Effect.Effect<string | undefined, SetupFailure, FileSystem.FileSystem> {
	return Effect.mapError(readOptionalText(join(root, path)), setupFailure);
}

export const readBaseline = Effect.fn("Engine.readBaseline")(function* (
	config: ResolvedConfig,
): Effect.fn.Return<BaselineFile, SetupFailure, FileSystem.FileSystem | Path.Path> {
	const files = new Map<string, Shard>();
	for (const path of yield* shardPaths(config).pipe(Effect.mapError(setupFailure))) {
		const raw = yield* readInput(config.root, path);
		if (raw === undefined) {
			continue;
		}
		const entries = yield* validOrFail(path, decodeBaseline(raw));
		for (const entry of entries) {
			const expected = shardOf(entry.file);
			if (expected !== path) {
				return yield* new SetupFailure({ message: `${entry.file} belongs in ${expected}, not ${path}.` });
			}
		}
		files.set(path, { entries, raw });
	}
	return { entries: [...files.values()].flatMap((file) => file.entries), files };
});
