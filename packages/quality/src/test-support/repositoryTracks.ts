import { existsSync } from "node:fs";
import { join } from "node:path";
import { repositoryStory } from "#test/repositoryStory.ts";
import { git } from "#testing/adapters/git.ts";

export function repositoryTracks(...paths: readonly string[]) {
	return repositoryStory.trait("history", `git tracks ${paths.join(", ")}, ignored or not, without a commit`, function* (engine) {
		if (!existsSync(join(engine.root, ".git"))) {
			yield* git(engine.root, "init", "--quiet");
		}
		yield* git(engine.root, "add", "--force", ...paths);
	});
}
