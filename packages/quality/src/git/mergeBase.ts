import { Effect } from "effect";
import type { ChildProcessSpawner } from "effect/process";
import { SetupFailure } from "#failure.ts";
import { run } from "#git/command.ts";

// Git lists refs in the order of their names, so the remote's own default branch comes before main.
const DEFAULT_BRANCHES = ["refs/remotes/origin/HEAD", "refs/remotes/origin/main"];

export const mergeBase = Effect.fn("Git.mergeBase")(function* (
	root: string,
): Effect.fn.Return<string, SetupFailure, ChildProcessSpawner.ChildProcessSpawner> {
	const [branch] = (yield* run(root, ["for-each-ref", "--format=%(refname)", ...DEFAULT_BRANCHES])).stdout.split("\n");
	if (branch === undefined || branch === "") {
		return yield* new SetupFailure({ message: "cannot find the default branch. Run `git remote set-head origin --auto`." });
	}
	const base = yield* run(root, ["merge-base", "HEAD", branch]);
	if (base.exitCode !== 0) {
		return yield* new SetupFailure({ message: "cannot find the merge base with the default branch. Run `git fetch --unshallow`." });
	}
	return base.stdout.trim();
});
