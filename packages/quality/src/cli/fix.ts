import { Clock, Console, Effect, FileSystem, Option, Path } from "effect";
import type { BiomeOptions } from "#biome/Options.ts";
import { biomeReport } from "#biome/report.ts";
import { lint } from "#cli/lint.ts";
import { loadConfig } from "#config/load.ts";
import { SetupFailure, setupFailure } from "#failure.ts";
import { restoreEffectNames } from "#imports/restoreEffectNames.ts";
import { orWhenAbsent } from "#inventory/filesystem.ts";
import { posix } from "#inventory/ignoreScope.ts";
import { ownedPaths } from "#inventory/ownedPaths.ts";
import { walk } from "#inventory/walk.ts";
import { sortManifests } from "#manifests/sorted.ts";
import { plural } from "#report/plural.ts";
import type { RuleServices } from "#rule.ts";

const MAX_FIX_ROUNDS = 5;

function changedBy(
	root: string,
	args: readonly string[],
	paths: readonly string[],
	options: BiomeOptions,
): Effect.Effect<number, SetupFailure, RuleServices> {
	return Effect.map(biomeReport(root, args, paths, options).pipe(Effect.mapError(setupFailure)), (report) => report.summary.changed);
}

const FIXES = ["check", "--write", "--unsafe", "--skip=assist/source/useSortedKeys", "--skip=lint/suspicious/noDuplicateObjectKeys"];

const writtenSince = Effect.fn("Cli.writtenSince")(function* (root: string, files: readonly string[], since: number) {
	const fs = yield* FileSystem.FileSystem;
	const { relative } = yield* Path.Path;
	const written = yield* Effect.filter(
		files,
		(file) =>
			orWhenAbsent(
				file,
				Effect.map(fs.stat(file), ({ mtime }) => Option.exists(mtime, (time) => time.getTime() >= since)),
				false,
			),
		{ concurrency: "unbounded" },
	);
	return written.map((file) => posix(relative(root, file)));
});

const settle = Effect.fn("Cli.settle")(function* (root: string, named: readonly string[], files: readonly string[], options: BiomeOptions) {
	let paths = named;
	for (let index = 1; index <= MAX_FIX_ROUNDS; index += 1) {
		const started = yield* Clock.currentTimeMillis;
		const fixed = yield* changedBy(root, FIXES, paths, options);
		const formatted = yield* changedBy(root, ["format", "--write"], paths, options);
		yield* Console.log(
			`quality: Biome round ${index} rewrote ${plural(fixed, "file")} with fixes and ${plural(formatted, "file")} with the format pass.`,
		);
		if (fixed + formatted === 0) {
			return;
		}
		// Biome only counts what it rewrote, and a second look at every file takes as long as the first.
		paths = named.includes(".") ? yield* Effect.mapError(writtenSince(root, files, started), setupFailure) : named;
	}
	return yield* new SetupFailure({
		message: `Biome still rewrote files after ${MAX_FIX_ROUNDS} rounds, so quality fix stopped. Two fixes probably undo each other.\nhelp: run \`biome check --write --unsafe --verbose\` to name the files, then repair the conflicting code by hand so both checks pass.`,
	});
});

export const fix = Effect.fn("Cli.fix")(function* (
	cwd: string,
	config: string | undefined,
	named: readonly string[],
): Effect.fn.Return<void, Effect.Error<ReturnType<typeof lint>>, Effect.Services<ReturnType<typeof lint>>> {
	const loaded = yield* loadConfig(cwd, config);
	const { root } = loaded;
	const { relative, resolve } = yield* Path.Path;
	const paths = named.length === 0 ? ["."] : named.map((path) => posix(relative(root, resolve(cwd, path))) || ".");
	const sorted = yield* Effect.mapError(sortManifests(root, paths), setupFailure);
	yield* Console.log(`quality: sort-package-json rewrote ${plural(sorted, "manifest")}.`);
	const files = yield* Effect.mapError(walk(root), setupFailure);
	const owned = yield* Effect.mapError(ownedPaths(root, files), setupFailure);
	const renamed = yield* Effect.mapError(restoreEffectNames(root, paths, files, owned), setupFailure);
	yield* Console.log(`quality: Effect's own module names came back in ${plural(renamed, "file")}.`);
	yield* settle(root, paths, files, { ...loaded, owned });
	// Whoever fixes the whole repository is about to run its tests, and a finding that only the gate names costs a second gate.
	if (named.length === 0) {
		yield* lint(cwd, config, undefined, []);
	}
});
