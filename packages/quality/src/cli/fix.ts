import { Console, Effect, FileSystem, Path } from "effect";
import type { BiomeOptions } from "#biome/Options.ts";
import { biomeReport } from "#biome/report.ts";
import { changedRanges } from "#cli/changedRanges.ts";
import { MAX_FIX_ROUNDS } from "#cli/limits.ts";
import { loadConfig } from "#config/load.ts";
import { SetupFailure, setupFailure } from "#failure.ts";
import { posix } from "#inventory/ignoreScope.ts";
import { ownedPaths } from "#inventory/ownedPaths.ts";
import { walk } from "#inventory/walk.ts";
import { sortManifests } from "#manifests/sorted.ts";
import { plural } from "#report/plural.ts";
import type { RuleServices } from "#rule.ts";

function isBinary(bytes: Uint8Array): boolean {
	return bytes.includes(0);
}

export function snapshotOf(root: string): Effect.Effect<ReadonlyMap<string, string>, SetupFailure, RuleServices> {
	return Effect.gen(function* () {
		const { relative } = yield* Path.Path;

		const fs = yield* FileSystem.FileSystem;
		const decoder = new TextDecoder();
		const paths = yield* walk(root);
		const texts = yield* Effect.forEach(paths, (path) =>
			Effect.map(fs.readFile(path), (bytes) => (isBinary(bytes) ? [] : [[posix(relative(root, path)), decoder.decode(bytes)] as const])),
		);
		return new Map(texts.flat());
	}).pipe(Effect.mapError(setupFailure));
}

export interface Pass<TFailure, TRequirements> {
	readonly label: string;
	readonly run: Effect.Effect<number, TFailure, TRequirements>;
}

export interface Settling<TFailure, TRequirements> {
	readonly passes: readonly Pass<TFailure, TRequirements>[];
	readonly snapshot: Effect.Effect<ReadonlyMap<string, string>, TFailure, TRequirements>;
}

function changedBy(
	root: string,
	args: readonly string[],
	paths: readonly string[],
	options: BiomeOptions,
): Effect.Effect<number, SetupFailure, RuleServices> {
	return Effect.map(biomeReport(root, args, paths, options).pipe(Effect.mapError(setupFailure)), (report) => report.summary.changed);
}

function biomePasses(root: string, paths: readonly string[], options: BiomeOptions): readonly Pass<SetupFailure, RuleServices>[] {
	return [
		{
			label: "with fixes",
			run: changedBy(
				root,
				["check", "--write", "--unsafe", "--skip=assist/source/useSortedKeys", "--skip=lint/suspicious/noDuplicateObjectKeys"],
				paths,
				options,
			),
		},
		{ label: "with the format pass", run: changedBy(root, ["format", "--write"], paths, options) },
	];
}

const round = Effect.fn("Cli.round")(function* <TFailure, TRequirements>(
	passes: readonly Pass<TFailure, TRequirements>[],
	index: number,
	afterEachPass: (label: string) => Effect.Effect<void, TFailure, TRequirements>,
): Effect.fn.Return<number, TFailure, TRequirements> {
	let total = 0;
	const parts: string[] = [];
	for (const pass of passes) {
		const changed = yield* pass.run;
		total += changed;
		parts.push(`${plural(changed, "file")} ${pass.label}`);
		yield* afterEachPass(pass.label);
	}
	yield* Console.log(`quality: Biome round ${index} rewrote ${parts.join(" and ")}.`);
	return total;
});

function unsettled(changed: ReadonlySet<string>): SetupFailure {
	const paths = [...changed].sort((left, right) => left.localeCompare(right));
	const stopped = `Biome still rewrote files after ${MAX_FIX_ROUNDS} rounds, so quality fix stopped.`;
	const named =
		paths.length > 0
			? [`${stopped} These ranges changed in the last round (before each pass):`, ...paths.map((path) => `  ${path}`)]
			: [
					`${stopped} The files it changed in the last round are ones quality fix does not read, such as files .gitignore lists.`,
					"Run `biome check --write --unsafe --verbose` to name them.",
				];
	return new SetupFailure({
		message: [...named, "Two fixes probably undo each other there. Repair the conflicting code by hand so both checks pass."].join("\n"),
	});
}

export const settle = Effect.fn("Cli.settle")(function* <TFailure, TRequirements>({
	passes,
	snapshot,
}: Settling<TFailure, TRequirements>): Effect.fn.Return<void, TFailure | SetupFailure, TRequirements> {
	for (let index = 1; index < MAX_FIX_ROUNDS; index += 1) {
		if ((yield* round(passes, index, () => Effect.void)) === 0) {
			return;
		}
	}
	const changed = new Set<string>();
	let previous = yield* snapshot;
	function record(label: string) {
		return Effect.map(snapshot, (current) => {
			for (const path of changedRanges(previous, current, label)) {
				changed.add(path);
			}
			previous = current;
		});
	}
	if ((yield* round(passes, MAX_FIX_ROUNDS, record)) === 0) {
		return;
	}
	return yield* unsettled(changed);
});

export const fix = Effect.fn("Cli.fix")(function* (
	cwd: string,
	config: string | undefined,
	named: readonly string[],
): Effect.fn.Return<void, SetupFailure, RuleServices> {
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
	yield* settle({ passes: biomePasses(root, paths, { ...loaded, owned }), snapshot: snapshotOf(root) });
});
