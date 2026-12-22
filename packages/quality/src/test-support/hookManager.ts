import { chmodSync } from "node:fs";
import { join } from "node:path";
import { checkoutStory } from "#test/checkoutStory.ts";
import { builtRepository, folderOf } from "#test/checkoutVerbs.ts";
import { git } from "#testing/adapters/git.ts";
import { writes } from "#testing/adapters/hookRepository.ts";
import type { SeedFile } from "#testing/adapters/tree.ts";

// The guard keeps the story honest: should git ever hand the hook GIT_WORK_TREE too, the commit fails instead of passing for another reason.
const GUARD = 'if [ -z "$GIT_DIR" ] || [ -n "$GIT_WORK_TREE" ]; then echo "git did not hand this hook GIT_DIR alone" >&2; exit 3; fi';

export function huskyRuns(...commands: readonly string[]) {
	return checkoutStory.trait(
		"hook",
		`husky's pre-commit hook runs ${commands.map((command) => `\`${command}\``).join(", then ")}, under the GIT_DIR git hands it without GIT_WORK_TREE`,
		function* (engine) {
			const { root } = builtRepository(engine);
			const husky = join(root, ".git", "husky");
			writes(husky, "pre-commit", ["#!/bin/sh -e", GUARD, 'PATH="$PWD/node_modules/.bin:$PATH"', ...commands, ""].join("\n"));
			chmodSync(join(husky, "pre-commit"), 0o755);
			yield* git(root, "config", "--local", "core.hooksPath", husky);
		},
	);
}

export interface FormerlyTracked {
	readonly debt: SeedFile;
	readonly file: SeedFile;
	readonly gitignore: SeedFile;
}

export function stopsTracking(worktree: string, { debt, file, gitignore }: FormerlyTracked) {
	return checkoutStory.trait(
		"checkout",
		`the worktree ${worktree} has committed ${file.path} with its debt, and the author now ignores the file in ${gitignore.path} and stages its removal from Git, keeping it on disk`,
		function* (engine) {
			const folder = folderOf(engine, worktree);
			writes(folder, file.path, file.content);
			writes(folder, debt.path, debt.content);
			yield* git(folder, "add", "--", file.path, debt.path);
			yield* git(folder, "commit", "--quiet", "--message", "Build output");
			writes(folder, gitignore.path, gitignore.content);
			yield* git(folder, "add", "--", gitignore.path);
			yield* git(folder, "rm", "--quiet", "--cached", "--", file.path);
		},
	);
}
