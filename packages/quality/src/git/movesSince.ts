import { Effect } from "effect";
import type { ChildProcessSpawner } from "effect/process";
import type { SetupFailure } from "#failure.ts";
import { gitOrFail } from "#git/command.ts";

// Only tracked files count: a move is seen once both of its sides are staged.
export function movesSince(
	root: string,
	revision: string,
): Effect.Effect<ReadonlyMap<string, string>, SetupFailure, ChildProcessSpawner.ChildProcessSpawner> {
	return Effect.map(
		gitOrFail(root, [
			"diff",
			"--no-color",
			"--no-ext-diff",
			"--find-renames",
			"--diff-filter=R",
			"--name-status",
			"-z",
			"--relative",
			revision,
			"--",
		]),
		(output) => {
			const fields = output.split("\0");
			const moves = new Map<string, string>();
			for (let index = 0; index + 2 < fields.length; index += 3) {
				moves.set(fields[index + 1] ?? "", fields[index + 2] ?? "");
			}
			return moves;
		},
	);
}
