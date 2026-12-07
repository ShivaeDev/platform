import * as NodePath from "@effect/platform-node/NodePath";
import { Effect, FileSystem, Path } from "effect";
import { readInput } from "#engine/baselineFile.ts";
import { SetupFailure } from "#failure.ts";

const LOCKFILE = "pnpm-lock.yaml";
const INSTALLED = "node_modules/.pnpm/lock.yaml";
const SEPARATOR = "\n---\n";

function stale(reason: string): SetupFailure {
	return new SetupFailure({
		message: `dependencies are out of date: run pnpm install.\nhelp: ${reason}, so the installed tools may not be the ones the lockfile pins; run \`pnpm install\`, then try again.`,
	});
}

function normalized(text: string): string {
	return text.replaceAll("\r\n", "\n");
}

// pnpm 11 and later write their own lockfile document ahead of the project's; node_modules keeps a copy of the project's document only.
function projectDocument(lockfile: string): string {
	const start = lockfile.lastIndexOf(SEPARATOR);
	return start === -1 ? lockfile : lockfile.slice(start + SEPARATOR.length);
}

// A stale install fails later as an opaque tool error, so this compares the two small files pnpm writes before any tool runs.
// A node_modules without pnpm's copy of the lockfile uses a layout this cannot judge, so it passes.
export const installedDependencies = Effect.fn("Engine.installedDependencies")(function* (root: string) {
	const { join } = yield* Path.Path.pipe(Effect.provide(NodePath.layer));

	const fs = yield* FileSystem.FileSystem;
	const lockfile = yield* readInput(root, LOCKFILE);
	if (lockfile === undefined) {
		return;
	}
	const installed = yield* readInput(root, INSTALLED);
	if (installed === undefined) {
		const present = yield* fs
			.exists(join(root, "node_modules"))
			.pipe(Effect.mapError((cause) => new SetupFailure({ cause, message: `cannot read ${join(root, "node_modules")}: ${cause.message}` })));
		if (!present) {
			return yield* stale(`${LOCKFILE} exists but node_modules does not`);
		}
		return;
	}
	const expected = normalized(lockfile);
	const actual = normalized(installed);
	if (actual !== expected && actual !== projectDocument(expected)) {
		return yield* stale(`${INSTALLED} differs from ${LOCKFILE}`);
	}
});
