import { dirname } from "node:path";
import { Effect } from "effect";
import { isolatedGit } from "@shivaedev/test-story/server/isolatedGit.ts";

export const git = Effect.fnUntraced(function* (root: string, ...args: readonly string[]) {
	const result = yield* isolatedGit(root, args);
	if (result.exitCode !== 0) {
		return yield* Effect.die(new Error(`git ${args.join(" ")} failed in ${root}: ${result.stderr}`));
	}
	return result.stdout;
});

export const initRepository = Effect.fnUntraced(function* (root: string, ...args: readonly string[]) {
	yield* git(dirname(root), "init", "-b", "main", ...args, root);
	// Detached maintenance can outlive the release commands' own git calls and race scoped directory removal.
	yield* git(root, "config", "maintenance.auto", "false");
	yield* git(root, "config", "gc.auto", "0");
});
