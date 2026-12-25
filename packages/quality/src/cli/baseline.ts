import { Console, Effect, type FileSystem, type Path } from "effect";
import type { ChildProcessSpawner } from "effect/process";
import type { BaselineEntry } from "#baseline/format.ts";
import { SHARD_NAME, saveShards } from "#baseline/shards.ts";
import { adopt, type Pruned, prune } from "#baseline/update.ts";
import { reportBaselineWrite } from "#cli/reportBaselineWrite.ts";
import { openSession, type Session } from "#engine/session.ts";
import { applyRegistry } from "#exceptions/registry.ts";
import type { SetupFailure } from "#failure.ts";
import { mergeBase } from "#git/mergeBase.ts";
import { movesSince } from "#git/movesSince.ts";
import { plural } from "#report/plural.ts";
import type { RuleServices } from "#rule.ts";

function save(session: Session, entries: readonly BaselineEntry[]): Effect.Effect<void, SetupFailure, FileSystem.FileSystem | Path.Path> {
	return saveShards(session.config, session.baseline.files, entries);
}

function unregistered(session: Session) {
	return applyRegistry(session.violations, session.registry, session.config).kept;
}

export const writeBaseline = Effect.fn("Cli.writeBaseline")(function* (
	cwd: string,
	config: string | undefined,
	rules: readonly string[],
): Effect.fn.Return<void, SetupFailure, RuleServices> {
	const session = yield* openSession(cwd, config, "full", rules);
	const existing = [...session.baseline.files.values()].flatMap((file) => file.entries);
	const adoption = adopt(existing, rules, unregistered(session));
	if (adoption.added === 0 && adoption.replaced === 0) {
		yield* Console.log(`quality: no violations to record; ${SHARD_NAME} is unchanged.`);
	} else {
		yield* save(session, adoption.entries);
		const replaced = adoption.replaced > 0 ? `, replacing ${plural(adoption.replaced, "entry", "entries")}` : "";
		yield* Console.log(`quality: recorded ${plural(adoption.added, "entry", "entries")} in ${SHARD_NAME}${replaced}.`);
	}
	yield* reportBaselineWrite(existing, adoption.entries, rules);
});

function changes(pruned: Pruned): string {
	const parts = [
		`removed ${plural(pruned.removed, "entry", "entries")}`,
		`lowered ${plural(pruned.lowered, "entry", "entries")}`,
		...(pruned.moved > 0 ? [`carried ${plural(pruned.moved, "entry", "entries")} to moved files`] : []),
	];
	return `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
}

function followedMoves(root: string): Effect.Effect<ReadonlyMap<string, string>, never, ChildProcessSpawner.ChildProcessSpawner> {
	return mergeBase(root).pipe(
		Effect.flatMap((base) => movesSince(root, base)),
		Effect.catch((failure) => Effect.as(Console.error(`quality: moved files are not followed: ${failure.message}`), new Map<string, string>())),
	);
}

export const pruneBaseline = Effect.fn("Cli.pruneBaseline")(function* (
	cwd: string,
	config: string | undefined,
): Effect.fn.Return<void, SetupFailure, RuleServices> {
	const session = yield* openSession(cwd, config);
	if (session.baseline.files.size === 0) {
		return yield* Console.log(`quality: no baseline at ${SHARD_NAME}; nothing to lower.`);
	}
	const pruned = prune(session.baseline.entries, unregistered(session), session.config, yield* followedMoves(session.config.root));
	const emptyShard = [...session.baseline.files.values()].some((file) => file.entries.length === 0);
	if (pruned.removed + pruned.lowered + pruned.moved > 0 || emptyShard) {
		yield* save(session, pruned.entries);
		yield* Console.log(`quality: ${changes(pruned)} in ${SHARD_NAME}.`);
	} else {
		yield* Console.log(`quality: ${SHARD_NAME} is current.`);
	}
});
