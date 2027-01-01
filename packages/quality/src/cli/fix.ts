import { Console, Effect, Path } from "effect";
import type { BiomeOptions } from "#biome/Options.ts";
import { biomeReport } from "#biome/report.ts";
import { lint } from "#cli/lint.ts";
import { loadConfig } from "#config/load.ts";
import { SetupFailure, setupFailure } from "#failure.ts";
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

const settle = Effect.fn("Cli.settle")(function* (root: string, paths: readonly string[], options: BiomeOptions) {
	const fixes = changedBy(
		root,
		["check", "--write", "--unsafe", "--skip=assist/source/useSortedKeys", "--skip=lint/suspicious/noDuplicateObjectKeys"],
		paths,
		options,
	);
	const format = changedBy(root, ["format", "--write"], paths, options);
	for (let index = 1; index <= MAX_FIX_ROUNDS; index += 1) {
		const fixed = yield* fixes;
		const formatted = yield* format;
		yield* Console.log(
			`quality: Biome round ${index} rewrote ${plural(fixed, "file")} with fixes and ${plural(formatted, "file")} with the format pass.`,
		);
		if (fixed + formatted === 0) {
			return;
		}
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
	const owned = yield* Effect.mapError(
		Effect.flatMap(walk(root), (walked) => ownedPaths(root, walked)),
		setupFailure,
	);
	yield* settle(root, paths, { ...loaded, owned });
	// Whoever fixes the whole repository is about to run its tests, and a finding that only the gate names costs a second gate.
	if (named.length === 0) {
		yield* lint(cwd, config, undefined, []);
	}
});
