import { join, relative } from "node:path";
import { Effect, FileSystem } from "effect";
import { Compiler } from "#compiler/service.ts";
import { withEffectNames } from "#imports/effectNames.ts";
import { readRequiredText } from "#inventory/filesystem.ts";
import { posix } from "#inventory/ignoreScope.ts";
import { isSource } from "#inventory/isSource.ts";
import { type OwnedPaths, withoutOwned } from "#inventory/ownedPaths.ts";

const RENAMES = /\bas\b[^;]*from "effect"/u;

export const restoreEffectNames = Effect.fn("Imports.restoreEffectNames")(function* (
	root: string,
	named: readonly string[],
	files: readonly string[],
	owned: OwnedPaths,
) {
	const fs = yield* FileSystem.FileSystem;
	const { sourceTrees } = yield* Compiler;
	const paths = withoutOwned(
		owned,
		files.map((file) => posix(relative(root, file))),
	).filter((path) => isSource(path) && named.some((name) => name === "." || path === name || path.startsWith(`${name}/`)));
	const sources = yield* Effect.forEach(paths, (path) => Effect.map(readRequiredText(join(root, path)), (text) => ({ path, text })), {
		concurrency: 16,
	});
	const rewritten = [...(yield* sourceTrees(sources.filter(({ text }) => RENAMES.test(text))))]
		.map(([{ path, text }, tree]) => ({ after: withEffectNames(tree), path, text }))
		.filter(({ after, text }) => after !== text);
	yield* Effect.forEach(rewritten, ({ after, path }) => fs.writeFileString(join(root, path), after), { discard: true });
	return rewritten.length;
});
