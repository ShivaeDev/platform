import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ruleStory } from "#test/ruleStory.ts";
import { commitAll, git } from "#testing/adapters/git.ts";

export function unusedWorktree() {
	return ruleStory.trait(
		"repository",
		"a nested git worktree has its own valid TypeScript config below a checkout with broken extends",
		function* ({ root }) {
			yield* git(root, "init", "--quiet");
			yield* commitAll(root, "Base");
			const child = join(root, ".worktrees", "app");
			yield* git(root, "worktree", "add", "--quiet", "-b", "app", child);
			writeFileSync(join(root, "tsconfig.json"), '{"extends":"./missing-parent.json"}');
			mkdirSync(join(child, "node_modules"), { recursive: true });
		},
	);
}
