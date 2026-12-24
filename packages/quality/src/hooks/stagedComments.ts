import { Effect, Path } from "effect";
import type { ResolvedConfig } from "#config/load.ts";
import { runRule } from "#engine/runRule.ts";
import { linesOf } from "#inventory/linesOf.ts";
import { ownedPaths, withoutOwned } from "#inventory/ownedPaths.ts";
import { isSource } from "#inventory/sourceExtensions.ts";
import { trackedPaths } from "#inventory/trackedPaths.ts";
import { manifestReader } from "#manifestReader.ts";

// The comment rules need only the text of a file, so they keep the hook near a second. A rule that reads the whole project does not.
export const stagedComments = Effect.fn("Hooks.stagedComments")(function* (config: ResolvedConfig, staged: readonly string[]) {
	const { normalize, sep } = yield* Path.Path;

	const zones = config.sources.map((zone) => normalize(`${zone}/`));
	const paths = staged.filter((path) => isSource(path) && zones.some((zone) => zone === `.${sep}` || `${path}/`.startsWith(zone)));
	if (paths.length === 0) {
		return [];
	}
	const owned = yield* ownedPaths(config.root, yield* trackedPaths(config.root));
	const readText = yield* manifestReader(config.root);
	const read = yield* Effect.forEach(withoutOwned(owned, paths), (path) =>
		Effect.map(readText(path), (text) => (text === undefined ? [] : [{ lines: linesOf(text), path, text }])),
	);
	const inputs = { files: paths, readText, root: config.root, sources: read.flat() };
	const found = yield* Effect.forEach(
		config.active.filter((rule) => rule.id.startsWith("comments/")),
		(rule) => runRule(rule, inputs),
	);
	return found.flat();
});
